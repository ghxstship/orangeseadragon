/**
 * Document Template Bridge
 *
 * Orchestrates the full lifecycle: install (customize), generate, and manage
 * document template instances and outputs. Parallel to workflow template-bridge.ts.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { CascadeScope } from '../catalog/template-registry';
import type { CascadeContext, ResolvedTemplate, TemplateOutput } from '../cascade/types';
import { getTemplateById } from '../catalog';
import { TemplateCascadeResolver } from '../cascade/resolver';
import { VariableResolverService } from './variable-resolver';
import { renderDocumentHtml, type RenderOptions } from './html-renderer';

// ── Install / Customize ─────────────────────────────────────────────────

export interface CustomizeTemplateOptions {
  definitionId: string;
  organizationId: string;
  scope: CascadeScope;
  scopeId: string | null;
  userId: string;
  nameOverride?: string;
  contentOverrides?: Record<string, string>;
  variableOverrides?: Record<string, unknown>;
  stylingOverrides?: Record<string, unknown>;
  approvalOverrides?: Record<string, unknown>;
  lockedFields?: string[];
}

export interface CustomizeResult {
  success: boolean;
  instanceId?: string;
  error?: string;
}

export async function customizeTemplate(
  supabase: SupabaseClient,
  options: CustomizeTemplateOptions,
): Promise<CustomizeResult> {
  const definition = getTemplateById(options.definitionId);
  if (!definition) {
    return { success: false, error: `Template "${options.definitionId}" not found in catalog` };
  }

  const { data, error } = await supabase
    .from('document_template_instances')
    .upsert(
      {
        definition_id: options.definitionId,
        organization_id: options.organizationId,
        scope: options.scope,
        scope_id: options.scopeId,
        name_override: options.nameOverride ?? null,
        content_overrides: options.contentOverrides ?? {},
        variable_overrides: options.variableOverrides ?? {},
        styling_overrides: options.stylingOverrides ?? {},
        approval_overrides: options.approvalOverrides ?? {},
        locked_fields: options.lockedFields ?? [],
        is_active: true,
        created_by: options.userId,
      },
      { onConflict: 'definition_id,organization_id,scope,scope_id' },
    )
    .select('id')
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, instanceId: data.id };
}

// ── Generate Document ───────────────────────────────────────────────────

export interface GenerateDocumentOptions {
  definitionId: string;
  organizationId: string;
  userId: string;
  departmentId?: string;
  teamId?: string;
  entityType?: string;
  entityId?: string;
  title?: string;
  variableOverrides?: Record<string, unknown>;
  outputFormat?: string;
  renderOptions?: RenderOptions;
}

export interface GenerateResult {
  success: boolean;
  outputId?: string;
  html?: string;
  resolved?: ResolvedTemplate;
  error?: string;
}

export async function generateDocument(
  supabase: SupabaseClient,
  options: GenerateDocumentOptions,
): Promise<GenerateResult> {
  const definition = getTemplateById(options.definitionId);
  if (!definition) {
    return { success: false, error: `Template "${options.definitionId}" not found in catalog` };
  }

  // 1. Resolve cascade
  const cascadeCtx: CascadeContext = {
    organizationId: options.organizationId,
    departmentId: options.departmentId,
    teamId: options.teamId,
    userId: options.userId,
  };

  const resolver = new TemplateCascadeResolver(supabase);
  const resolved = await resolver.resolve(definition, cascadeCtx);

  // 2. Resolve variables from entity data + user overrides
  const variableResolver = new VariableResolverService(supabase);
  const variableResult = await variableResolver.resolve(
    definition.contentSchema.variables,
    {
      organizationId: options.organizationId,
      entityType: options.entityType,
      entityId: options.entityId,
      userOverrides: options.variableOverrides,
    },
  );

  // Merge resolved variables into the cascade-resolved template
  const mergedVariables = { ...resolved.variables };
  for (const [key, value] of Object.entries(variableResult.values)) {
    if (value !== null && value !== undefined) {
      mergedVariables[key] = value;
    }
  }
  resolved.variables = mergedVariables;

  // 3. Render HTML
  const rendered = renderDocumentHtml(definition, resolved, options.renderOptions);

  // 4. Persist output
  const title = options.title ?? resolved.name;
  const { data, error } = await supabase
    .from('document_template_outputs')
    .insert({
      definition_id: options.definitionId,
      organization_id: options.organizationId,
      created_by: options.userId,
      entity_type: options.entityType ?? null,
      entity_id: options.entityId ?? null,
      title,
      resolved_content: resolved.content,
      resolved_variables: mergedVariables,
      output_format: options.outputFormat ?? 'pdf',
      status: definition.approvalConfig.required ? 'pending_approval' : 'draft',
      metadata: {
        source_map: resolved.sourceMap,
        variable_errors: variableResult.errors,
        variable_missing: variableResult.missing,
      },
    })
    .select('id')
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  return {
    success: true,
    outputId: data.id,
    html: rendered.html,
    resolved,
  };
}

// ── Approve / Send ──────────────────────────────────────────────────────

export async function approveOutput(
  supabase: SupabaseClient,
  outputId: string,
  userId: string,
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from('document_template_outputs')
    .update({
      status: 'approved',
      approved_by: userId,
      approved_at: new Date().toISOString(),
    })
    .eq('id', outputId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function markOutputSent(
  supabase: SupabaseClient,
  outputId: string,
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from('document_template_outputs')
    .update({
      status: 'sent',
      sent_at: new Date().toISOString(),
    })
    .eq('id', outputId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function archiveOutput(
  supabase: SupabaseClient,
  outputId: string,
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from('document_template_outputs')
    .update({ status: 'archived' })
    .eq('id', outputId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

// ── List Outputs ────────────────────────────────────────────────────────

export async function listOutputs(
  supabase: SupabaseClient,
  organizationId: string,
  filters?: {
    definitionId?: string;
    entityType?: string;
    entityId?: string;
    status?: string;
    createdBy?: string;
    limit?: number;
    offset?: number;
  },
): Promise<{ data: TemplateOutput[]; total: number; error?: string }> {
  let query = supabase
    .from('document_template_outputs')
    .select('*', { count: 'exact' })
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  if (filters?.definitionId) query = query.eq('definition_id', filters.definitionId);
  if (filters?.entityType) query = query.eq('entity_type', filters.entityType);
  if (filters?.entityId) query = query.eq('entity_id', filters.entityId);
  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.createdBy) query = query.eq('created_by', filters.createdBy);

  const limit = filters?.limit ?? 25;
  const offset = filters?.offset ?? 0;
  query = query.range(offset, offset + limit - 1);

  const { data, count, error } = await query;

  if (error) return { data: [], total: 0, error: error.message };

  return {
    data: (data ?? []) as unknown as TemplateOutput[],
    total: count ?? 0,
  };
}
