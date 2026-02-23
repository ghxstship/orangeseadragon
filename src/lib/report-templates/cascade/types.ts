/**
 * ═══════════════════════════════════════════════════════════════════════════
 * REPORT TEMPLATE CASCADE — Type Definitions
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Defines the multi-level customization cascade for report templates.
 * Pattern mirrors preference-cascade.service.ts with 5 scopes.
 */

import type {
  ReportMetric,
  ReportDimension,
  ReportFilter,
  ReportTarget,
  ReportChartType,
  ReportPeriod,
  OutputFormat,
} from '../catalog/report-registry';

// ─── Cascade Scopes (highest priority first) ─────────────────────────────────

export type ReportCascadeScope =
  | 'individual'
  | 'team'
  | 'department'
  | 'organization'
  | 'system';

export const SCOPE_PRIORITY: Record<ReportCascadeScope, number> = {
  individual: 1,
  team: 2,
  department: 3,
  organization: 4,
  system: 5,
};

// ─── Customizable Fields ─────────────────────────────────────────────────────

export interface ReportTemplateOverride {
  /** Which fields this override applies to */
  metrics?: ReportMetric[];
  dimensions?: ReportDimension[];
  filters?: ReportFilter[];
  targets?: ReportTarget[];
  chartType?: ReportChartType;
  defaultPeriod?: ReportPeriod;
  outputFormats?: OutputFormat[];
  /** Schedule overrides */
  scheduleFrequency?: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  scheduleFormat?: OutputFormat;
  scheduleRecipientRoles?: string[];
  /** Branding overrides */
  brandingLogoUrl?: string;
  brandingPrimaryColor?: string;
  brandingFooterText?: string;
  /** Permission overrides */
  visibleToRoles?: string[];
  /** Custom display name */
  displayName?: string;
  /** Custom description */
  displayDescription?: string;
}

// ─── Lock Mechanism ──────────────────────────────────────────────────────────

export type LockableField = keyof ReportTemplateOverride;

export interface FieldLock {
  field: LockableField;
  lockedBy: ReportCascadeScope;
  reason?: string;
}

// ─── Instance Record ─────────────────────────────────────────────────────────

export interface ReportTemplateInstance {
  id: string;
  templateId: string;
  organizationId: string;
  scope: ReportCascadeScope;
  /** Scope target: department name, team id, or user id */
  scopeTargetId?: string;
  overrides: ReportTemplateOverride;
  lockedFields: FieldLock[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Resolved Template ───────────────────────────────────────────────────────

export interface ResolvedReportTemplate {
  /** Original system template id */
  templateId: string;
  /** Effective values after cascade resolution */
  effective: ReportTemplateOverride;
  /** Which scope each field was resolved from */
  fieldSources: Partial<Record<LockableField, ReportCascadeScope>>;
  /** Fields that are locked and cannot be overridden at lower scopes */
  lockedFields: FieldLock[];
  /** All instances that contributed to this resolution */
  contributingInstances: ReportTemplateInstance[];
}

// ─── Output Record ───────────────────────────────────────────────────────────

export interface ReportTemplateOutput {
  id: string;
  templateId: string;
  instanceId?: string;
  organizationId: string;
  generatedBy: string;
  generatedAt: string;
  format: OutputFormat;
  status: 'generating' | 'completed' | 'failed' | 'archived';
  /** JSON result data */
  resultData?: Record<string, unknown>;
  /** Storage URL for exported file */
  fileUrl?: string;
  /** Metadata about the generation */
  metadata?: {
    rowCount?: number;
    executionMs?: number;
    periodStart?: string;
    periodEnd?: string;
    filters?: ReportFilter[];
  };
}
