-- ═══════════════════════════════════════════════════════════════════════════
-- REPORT TEMPLATE LIBRARY — Database Migration
-- ═══════════════════════════════════════════════════════════════════════════
-- Creates 3 tables for the report template library:
--   1. report_template_definitions — system-shipped seed (read-only)
--   2. report_template_instances   — org/dept/team/individual overrides
--   3. report_template_outputs     — generated report snapshots
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1. Report Template Definitions (System Seed) ────────────────────────────

CREATE TABLE IF NOT EXISTS report_template_definitions (
  id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id     text NOT NULL UNIQUE,
  catalog_number  integer NOT NULL UNIQUE,
  slug            text NOT NULL UNIQUE,
  name            text NOT NULL,
  description     text NOT NULL,
  long_description text,
  department      text NOT NULL,
  team            text NOT NULL,
  category        text NOT NULL,
  subcategory     text,
  tags            text[] DEFAULT '{}',
  icon            text NOT NULL DEFAULT 'BarChart3',
  readiness_status text NOT NULL DEFAULT 'ready',
  chart_type      text NOT NULL DEFAULT 'bar',
  data_source     text NOT NULL,
  metrics         jsonb NOT NULL DEFAULT '[]',
  dimensions      jsonb NOT NULL DEFAULT '[]',
  filters         jsonb DEFAULT '[]',
  targets         jsonb DEFAULT '[]',
  default_period  text NOT NULL DEFAULT 'month',
  output_formats  text[] DEFAULT '{pdf,csv,xlsx}',
  schedule_config jsonb,
  entity_bindings text[] DEFAULT '{}',
  industry_relevance text[] DEFAULT '{all}',
  compliance_relevance text[] DEFAULT '{}',
  estimated_complexity text NOT NULL DEFAULT 'simple',
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rtd_department ON report_template_definitions(department);
CREATE INDEX IF NOT EXISTS idx_rtd_category ON report_template_definitions(category);
CREATE INDEX IF NOT EXISTS idx_rtd_slug ON report_template_definitions(slug);
CREATE INDEX IF NOT EXISTS idx_rtd_catalog_number ON report_template_definitions(catalog_number);
-- ─── 2. Report Template Instances (Org/Dept/Team/Individual Overrides) ───────

CREATE TABLE IF NOT EXISTS report_template_instances (
  id                uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id       text NOT NULL,
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  scope             text NOT NULL CHECK (scope IN ('organization', 'department', 'team', 'individual')),
  scope_target_id   text DEFAULT '',
  overrides         jsonb NOT NULL DEFAULT '{}',
  locked_fields     jsonb NOT NULL DEFAULT '[]',
  created_by        uuid NOT NULL REFERENCES auth.users(id),
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now(),
  UNIQUE(template_id, organization_id, scope, scope_target_id)
);
CREATE INDEX IF NOT EXISTS idx_rti_template ON report_template_instances(template_id);
CREATE INDEX IF NOT EXISTS idx_rti_org ON report_template_instances(organization_id);
CREATE INDEX IF NOT EXISTS idx_rti_scope ON report_template_instances(scope);
-- ─── 3. Report Template Outputs (Generated Snapshots) ────────────────────────

CREATE TABLE IF NOT EXISTS report_template_outputs (
  id                uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id       text NOT NULL,
  instance_id       uuid REFERENCES report_template_instances(id) ON DELETE SET NULL,
  organization_id   uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  generated_by      uuid NOT NULL REFERENCES auth.users(id),
  generated_at      timestamptz DEFAULT now(),
  format            text NOT NULL DEFAULT 'json',
  status            text NOT NULL DEFAULT 'generating' CHECK (status IN ('generating', 'completed', 'failed', 'archived')),
  result_data       jsonb,
  file_url          text,
  metadata          jsonb,
  created_at        timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rto_template ON report_template_outputs(template_id);
CREATE INDEX IF NOT EXISTS idx_rto_org ON report_template_outputs(organization_id);
CREATE INDEX IF NOT EXISTS idx_rto_status ON report_template_outputs(status);
CREATE INDEX IF NOT EXISTS idx_rto_generated_at ON report_template_outputs(generated_at DESC);
-- ─── RLS Policies ────────────────────────────────────────────────────────────

ALTER TABLE report_template_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_template_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_template_outputs ENABLE ROW LEVEL SECURITY;
-- Definitions: readable by all authenticated users (system seed)
DROP POLICY IF EXISTS "report_template_definitions_select" ON report_template_definitions;
CREATE POLICY "report_template_definitions_select" ON report_template_definitions
  FOR SELECT TO authenticated USING (true);
-- Instances: org-scoped CRUD
DROP POLICY IF EXISTS "report_template_instances_select" ON report_template_instances;
CREATE POLICY "report_template_instances_select" ON report_template_instances
  FOR SELECT TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));
DROP POLICY IF EXISTS "report_template_instances_insert" ON report_template_instances;
CREATE POLICY "report_template_instances_insert" ON report_template_instances
  FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));
DROP POLICY IF EXISTS "report_template_instances_update" ON report_template_instances;
CREATE POLICY "report_template_instances_update" ON report_template_instances
  FOR UPDATE TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));
DROP POLICY IF EXISTS "report_template_instances_delete" ON report_template_instances;
CREATE POLICY "report_template_instances_delete" ON report_template_instances
  FOR DELETE TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));
-- Outputs: org-scoped read + insert
DROP POLICY IF EXISTS "report_template_outputs_select" ON report_template_outputs;
CREATE POLICY "report_template_outputs_select" ON report_template_outputs
  FOR SELECT TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));
DROP POLICY IF EXISTS "report_template_outputs_insert" ON report_template_outputs;
CREATE POLICY "report_template_outputs_insert" ON report_template_outputs
  FOR INSERT TO authenticated
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));
DROP POLICY IF EXISTS "report_template_outputs_update" ON report_template_outputs;
CREATE POLICY "report_template_outputs_update" ON report_template_outputs
  FOR UPDATE TO authenticated
  USING (organization_id IN (
    SELECT organization_id FROM users WHERE id = auth.uid()
  ));
-- ─── Updated-at Triggers ─────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_report_template_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_rtd_updated_at ON report_template_definitions;
CREATE TRIGGER trg_rtd_updated_at
  BEFORE UPDATE ON report_template_definitions
  FOR EACH ROW EXECUTE FUNCTION update_report_template_updated_at();
DROP TRIGGER IF EXISTS trg_rti_updated_at ON report_template_instances;
CREATE TRIGGER trg_rti_updated_at
  BEFORE UPDATE ON report_template_instances
  FOR EACH ROW EXECUTE FUNCTION update_report_template_updated_at();
