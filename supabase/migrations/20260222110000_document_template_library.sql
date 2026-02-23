-- Document Template Library — 3 tables + RLS + indexes
-- Supports multi-level cascade customization (system → org → dept → team → individual)

-- ── 1. document_template_definitions (system-shipped seed, read-only) ────

CREATE TABLE IF NOT EXISTS public.document_template_definitions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  catalog_id    text UNIQUE NOT NULL,
  catalog_number integer UNIQUE NOT NULL,
  slug          text UNIQUE NOT NULL,
  name          text NOT NULL,
  description   text NOT NULL,
  long_description text,
  department    text NOT NULL,
  team          text NOT NULL,
  category      text NOT NULL,
  subcategory   text,
  tags          text[] DEFAULT '{}',
  icon          text NOT NULL DEFAULT 'FileText',
  output_formats text[] DEFAULT '{pdf}',
  readiness_status text NOT NULL DEFAULT 'ready',
  entity_bindings text[] DEFAULT '{}',
  content_schema jsonb NOT NULL DEFAULT '{}',
  approval_config jsonb NOT NULL DEFAULT '{}',
  estimated_pages integer DEFAULT 1,
  industry_relevance text[] DEFAULT '{all}',
  compliance_relevance text[] DEFAULT '{}',
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.document_template_definitions IS 'System-shipped document template definitions (read-only seed catalog)';
-- ── 2. document_template_instances (org/dept/team/individual overrides) ──

CREATE TABLE IF NOT EXISTS public.document_template_instances (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id     uuid NOT NULL REFERENCES public.document_template_definitions(id) ON DELETE CASCADE,
  organization_id   uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  scope             text NOT NULL CHECK (scope IN ('organization', 'department', 'team', 'individual')),
  scope_id          text,
  name_override     text,
  content_overrides jsonb NOT NULL DEFAULT '{}',
  variable_overrides jsonb NOT NULL DEFAULT '{}',
  styling_overrides jsonb NOT NULL DEFAULT '{}',
  approval_overrides jsonb NOT NULL DEFAULT '{}',
  locked_fields     text[] DEFAULT '{}',
  is_active         boolean NOT NULL DEFAULT true,
  is_default        boolean NOT NULL DEFAULT false,
  created_by        uuid REFERENCES auth.users(id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (definition_id, organization_id, scope, scope_id)
);
COMMENT ON TABLE public.document_template_instances IS 'Organization/department/team/individual template overrides with cascade';
-- ── 3. document_template_outputs (generated documents) ──────────────────

CREATE TABLE IF NOT EXISTS public.document_template_outputs (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id       uuid REFERENCES public.document_template_instances(id) ON DELETE SET NULL,
  definition_id     uuid NOT NULL REFERENCES public.document_template_definitions(id),
  organization_id   uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by        uuid NOT NULL REFERENCES auth.users(id),
  entity_type       text,
  entity_id         uuid,
  title             text NOT NULL,
  resolved_content  jsonb NOT NULL DEFAULT '{}',
  resolved_variables jsonb NOT NULL DEFAULT '{}',
  output_format     text NOT NULL DEFAULT 'pdf',
  file_url          text,
  file_size         bigint,
  status            text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'approved', 'sent', 'archived')),
  approved_by       uuid REFERENCES auth.users(id),
  approved_at       timestamptz,
  sent_at           timestamptz,
  metadata          jsonb NOT NULL DEFAULT '{}',
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.document_template_outputs IS 'Generated document outputs from template rendering';
-- ── Indexes ─────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_dtd_department ON public.document_template_definitions(department);
CREATE INDEX IF NOT EXISTS idx_dtd_category ON public.document_template_definitions(category);
CREATE INDEX IF NOT EXISTS idx_dtd_catalog_id ON public.document_template_definitions(catalog_id);
CREATE INDEX IF NOT EXISTS idx_dtd_entity_bindings ON public.document_template_definitions USING gin(entity_bindings);
CREATE INDEX IF NOT EXISTS idx_dtd_tags ON public.document_template_definitions USING gin(tags);
CREATE INDEX IF NOT EXISTS idx_dti_definition ON public.document_template_instances(definition_id);
CREATE INDEX IF NOT EXISTS idx_dti_org ON public.document_template_instances(organization_id);
CREATE INDEX IF NOT EXISTS idx_dti_scope ON public.document_template_instances(organization_id, scope, scope_id);
CREATE INDEX IF NOT EXISTS idx_dto_definition ON public.document_template_outputs(definition_id);
CREATE INDEX IF NOT EXISTS idx_dto_org ON public.document_template_outputs(organization_id);
CREATE INDEX IF NOT EXISTS idx_dto_entity ON public.document_template_outputs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_dto_created_by ON public.document_template_outputs(created_by);
CREATE INDEX IF NOT EXISTS idx_dto_status ON public.document_template_outputs(status);
-- ── RLS Policies ────────────────────────────────────────────────────────

ALTER TABLE public.document_template_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_template_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_template_outputs ENABLE ROW LEVEL SECURITY;
-- Definitions: readable by all authenticated users (system catalog)
DROP POLICY IF EXISTS "dtd_select_authenticated" ON public.document_template_definitions;
CREATE POLICY "dtd_select_authenticated" ON public.document_template_definitions
  FOR SELECT TO authenticated USING (true);
-- Instances: org-scoped read/write
DROP POLICY IF EXISTS "dti_select_org" ON public.document_template_instances;
CREATE POLICY "dti_select_org" ON public.document_template_instances
  FOR SELECT TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));
DROP POLICY IF EXISTS "dti_insert_org" ON public.document_template_instances;
CREATE POLICY "dti_insert_org" ON public.document_template_instances
  FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));
DROP POLICY IF EXISTS "dti_update_org" ON public.document_template_instances;
CREATE POLICY "dti_update_org" ON public.document_template_instances
  FOR UPDATE TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));
DROP POLICY IF EXISTS "dti_delete_org" ON public.document_template_instances;
CREATE POLICY "dti_delete_org" ON public.document_template_instances
  FOR DELETE TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));
-- Outputs: org-scoped read/write
DROP POLICY IF EXISTS "dto_select_org" ON public.document_template_outputs;
CREATE POLICY "dto_select_org" ON public.document_template_outputs
  FOR SELECT TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));
DROP POLICY IF EXISTS "dto_insert_org" ON public.document_template_outputs;
CREATE POLICY "dto_insert_org" ON public.document_template_outputs
  FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));
DROP POLICY IF EXISTS "dto_update_org" ON public.document_template_outputs;
CREATE POLICY "dto_update_org" ON public.document_template_outputs
  FOR UPDATE TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));
DROP POLICY IF EXISTS "dto_delete_org" ON public.document_template_outputs;
CREATE POLICY "dto_delete_org" ON public.document_template_outputs
  FOR DELETE TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));
-- ── Updated-at trigger ──────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_dtd_updated_at ON public.document_template_definitions;
CREATE TRIGGER trg_dtd_updated_at
  BEFORE UPDATE ON public.document_template_definitions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS trg_dti_updated_at ON public.document_template_instances;
CREATE TRIGGER trg_dti_updated_at
  BEFORE UPDATE ON public.document_template_instances
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS trg_dto_updated_at ON public.document_template_outputs;
CREATE TRIGGER trg_dto_updated_at
  BEFORE UPDATE ON public.document_template_outputs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
