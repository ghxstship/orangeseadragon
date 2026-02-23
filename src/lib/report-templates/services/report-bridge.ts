/**
 * ═══════════════════════════════════════════════════════════════════════════
 * REPORT BRIDGE — Template Lifecycle Management
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Handles installation, customization, generation, and output management
 * for report template instances. Bridges the catalog with the database.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import type { ReportTemplateDefinition, OutputFormat } from '../catalog/report-registry';
import type {
  ReportTemplateInstance,
  ReportTemplateOverride,
  ReportTemplateOutput,
  ReportCascadeScope,
  FieldLock,
} from '../cascade/types';
import { getReportTemplate } from '../catalog';
import { resolveReportCascade, mergeWithBaseTemplate } from '../cascade/resolver';
import { executeReport, aggregateResults } from './report-renderer';

// ─── Instance Management ─────────────────────────────────────────────────────

export interface CustomizeTemplateParams {
  templateId: string;
  organizationId: string;
  scope: ReportCascadeScope;
  scopeTargetId?: string;
  overrides: ReportTemplateOverride;
  lockedFields?: FieldLock[];
  userId: string;
}

export async function customizeTemplate(
  supabase: SupabaseClient,
  params: CustomizeTemplateParams,
): Promise<ReportTemplateInstance | null> {
  const { templateId, organizationId, scope, scopeTargetId, overrides, lockedFields, userId } = params;

  // Verify template exists
  const template = getReportTemplate(templateId);
  if (!template) return null;

  // Check for existing instance at this scope
  const { data: existing } = await supabase
    .from('report_template_instances')
    .select('id')
    .eq('template_id', templateId)
    .eq('organization_id', organizationId)
    .eq('scope', scope)
    .eq('scope_target_id', scopeTargetId ?? '')
    .maybeSingle();

  if (existing) {
    // Update existing instance
    const { data, error } = await supabase
      .from('report_template_instances')
      .update({
        overrides,
        locked_fields: lockedFields ?? [],
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) {
      console.error('[ReportBridge] Error updating instance:', error.message);
      return null;
    }
    return mapInstanceFromDb(data);
  }

  // Create new instance
  const { data, error } = await supabase
    .from('report_template_instances')
    .insert({
      template_id: templateId,
      organization_id: organizationId,
      scope,
      scope_target_id: scopeTargetId ?? '',
      overrides,
      locked_fields: lockedFields ?? [],
      created_by: userId,
    })
    .select()
    .single();

  if (error) {
    console.error('[ReportBridge] Error creating instance:', error.message);
    return null;
  }
  return mapInstanceFromDb(data);
}

// ─── Resolution ──────────────────────────────────────────────────────────────

export interface ResolveTemplateParams {
  templateId: string;
  organizationId: string;
  userId: string;
  teamId?: string;
  departmentId?: string;
}

export async function resolveTemplate(
  supabase: SupabaseClient,
  params: ResolveTemplateParams,
): Promise<ReportTemplateDefinition | null> {
  const template = getReportTemplate(params.templateId);
  if (!template) return null;

  // Fetch all instances for this template in this org
  const { data: instances } = await supabase
    .from('report_template_instances')
    .select('*')
    .eq('template_id', params.templateId)
    .eq('organization_id', params.organizationId);

  if (!instances || instances.length === 0) return template;

  const mapped = instances.map(mapInstanceFromDb);
  const resolved = resolveReportCascade({
    template,
    instances: mapped,
    userContext: {
      userId: params.userId,
      teamId: params.teamId,
      departmentId: params.departmentId,
      organizationId: params.organizationId,
    },
  });

  return mergeWithBaseTemplate(template, resolved);
}

// ─── Generation ──────────────────────────────────────────────────────────────

export interface GenerateReportParams {
  templateId: string;
  organizationId: string;
  userId: string;
  teamId?: string;
  departmentId?: string;
  periodStart?: string;
  periodEnd?: string;
  instanceId?: string;
}

export async function generateReport(
  supabase: SupabaseClient,
  params: GenerateReportParams,
): Promise<ReportTemplateOutput | null> {
  // Resolve the effective template
  const effectiveTemplate = await resolveTemplate(supabase, {
    templateId: params.templateId,
    organizationId: params.organizationId,
    userId: params.userId,
    teamId: params.teamId,
    departmentId: params.departmentId,
  });

  if (!effectiveTemplate) return null;

  // Execute the report
  const result = await executeReport({
    template: effectiveTemplate,
    supabase,
    organizationId: params.organizationId,
    periodStart: params.periodStart,
    periodEnd: params.periodEnd,
  });

  // Aggregate results
  const aggregated = aggregateResults(result.data, effectiveTemplate);

  // Store output
  const { data: output, error } = await supabase
    .from('report_template_outputs')
    .insert({
      template_id: params.templateId,
      instance_id: params.instanceId ?? null,
      organization_id: params.organizationId,
      generated_by: params.userId,
      format: 'json',
      status: 'completed',
      result_data: aggregated,
      metadata: result.metadata,
    })
    .select()
    .single();

  if (error) {
    console.error('[ReportBridge] Error storing output:', error.message);
    return null;
  }

  return mapOutputFromDb(output);
}

// ─── Output Management ───────────────────────────────────────────────────────

export async function getReportOutputs(
  supabase: SupabaseClient,
  params: {
    organizationId: string;
    templateId?: string;
    limit?: number;
  },
): Promise<ReportTemplateOutput[]> {
  let query = supabase
    .from('report_template_outputs')
    .select('*')
    .eq('organization_id', params.organizationId)
    .order('generated_at', { ascending: false });

  if (params.templateId) {
    query = query.eq('template_id', params.templateId);
  }

  if (params.limit) {
    query = query.limit(params.limit);
  }

  const { data, error } = await query;
  if (error) {
    console.error('[ReportBridge] Error fetching outputs:', error.message);
    return [];
  }

  return (data ?? []).map(mapOutputFromDb);
}

export async function archiveOutput(
  supabase: SupabaseClient,
  outputId: string,
): Promise<boolean> {
  const { error } = await supabase
    .from('report_template_outputs')
    .update({ status: 'archived' })
    .eq('id', outputId);

  if (error) {
    console.error('[ReportBridge] Error archiving output:', error.message);
    return false;
  }
  return true;
}

// ─── DB Row Types ────────────────────────────────────────────────────────────

type InstanceRow = Database['public']['Tables']['report_template_instances']['Row'];
type OutputRow = Database['public']['Tables']['report_template_outputs']['Row'];

// ─── DB Mappers ──────────────────────────────────────────────────────────────

function mapInstanceFromDb(row: InstanceRow): ReportTemplateInstance {
  return {
    id: row.id,
    templateId: row.template_id,
    organizationId: row.organization_id,
    scope: row.scope as ReportCascadeScope,
    scopeTargetId: row.scope_target_id || undefined,
    overrides: (row.overrides ?? {}) as unknown as ReportTemplateOverride,
    lockedFields: (row.locked_fields ?? []) as unknown as FieldLock[],
    createdBy: row.created_by,
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? new Date().toISOString(),
  };
}

function mapOutputFromDb(row: OutputRow): ReportTemplateOutput {
  return {
    id: row.id,
    templateId: row.template_id,
    instanceId: row.instance_id ?? undefined,
    organizationId: row.organization_id,
    generatedBy: row.generated_by,
    generatedAt: row.generated_at ?? new Date().toISOString(),
    format: row.format as OutputFormat,
    status: row.status as ReportTemplateOutput['status'],
    resultData: (row.result_data as Record<string, unknown>) ?? undefined,
    fileUrl: row.file_url ?? undefined,
    metadata: (row.metadata as ReportTemplateOutput['metadata']) ?? undefined,
  };
}
