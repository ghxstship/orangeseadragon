/**
 * ═══════════════════════════════════════════════════════════════════════════
 * REPORT TEMPLATE REGISTRY — SSOT Type Definitions
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Single Source of Truth for the Report Template Library data model.
 * Mirrors the WorkflowPlugin interface from the workflow catalog.
 */

// ─── Enums & Literal Unions ──────────────────────────────────────────────────

export type ReportDepartment =
  | 'productions'
  | 'finance'
  | 'people'
  | 'business'
  | 'operations'
  | 'assets'
  | 'compliance'
  | 'core'
  | 'network'
  | 'procurement'
  | 'analytics'
  | 'support';

export type ReportCategory =
  | 'financial'
  | 'utilization'
  | 'sales'
  | 'project'
  | 'people'
  | 'operations'
  | 'compliance'
  | 'executive'
  | 'custom'
  | 'production'
  | 'asset'
  | 'procurement'
  | 'support'
  | 'network'
  | 'marketing';

export type ReportChartType =
  | 'bar'
  | 'horizontal-bar'
  | 'line'
  | 'area'
  | 'stacked-area'
  | 'pie'
  | 'donut'
  | 'scatter'
  | 'radar'
  | 'funnel'
  | 'table'
  | 'kpi'
  | 'heatmap'
  | 'gauge'
  | 'treemap'
  | 'waterfall'
  | 'combo';

export type AggregationFunction =
  | 'sum'
  | 'avg'
  | 'count'
  | 'min'
  | 'max'
  | 'median'
  | 'distinct_count';

export type ReportPeriod =
  | 'day'
  | 'week'
  | 'month'
  | 'quarter'
  | 'year'
  | 'custom'
  | 'fiscal_quarter'
  | 'fiscal_year';

export type OutputFormat = 'pdf' | 'csv' | 'xlsx' | 'json' | 'html';

export type ReadinessStatus = 'ready' | 'needs_customization' | 'framework_only';

// ─── Sub-Interfaces ──────────────────────────────────────────────────────────

export interface ReportMetric {
  key: string;
  label: string;
  field: string;
  aggregation: AggregationFunction;
  format?: 'currency' | 'percentage' | 'number' | 'hours' | 'days' | 'count';
  color?: string;
  description?: string;
}

export interface ReportDimension {
  key: string;
  label: string;
  field: string;
  groupBy?: boolean;
  sortDirection?: 'asc' | 'desc';
  drillDown?: string;
}

export interface ReportFilter {
  field: string;
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'between' | 'like';
  value: unknown;
  label?: string;
  userConfigurable?: boolean;
}

export interface ReportTarget {
  metricKey: string;
  value: number;
  label?: string;
  color?: string;
}

export interface ScheduleConfig {
  defaultFrequency?: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  defaultFormat?: OutputFormat;
  defaultRecipientRoles?: string[];
}

// ─── Main Definition ─────────────────────────────────────────────────────────

export interface ReportTemplateDefinition {
  /** Unique template identifier (e.g. "revenue-by-month") */
  id: string;
  /** Catalog number (1–197) */
  catalogNumber: number;
  /** URL-safe slug */
  slug: string;
  /** Human-readable name */
  name: string;
  /** One-line description */
  description: string;
  /** Extended description for detail page */
  longDescription?: string;
  /** Owning department */
  department: ReportDepartment;
  /** Functional team within the department */
  team: string;
  /** Primary category for grouping */
  category: ReportCategory;
  /** Sub-category for finer grouping */
  subcategory?: string;
  /** Searchable tags */
  tags: string[];
  /** Lucide icon name */
  icon: string;
  /** Deployment readiness */
  readinessStatus: ReadinessStatus;
  /** Default chart visualization */
  chartType: ReportChartType;
  /** Supabase table or RPC function name */
  dataSource: string;
  /** Metrics to compute */
  metrics: ReportMetric[];
  /** Grouping dimensions */
  dimensions: ReportDimension[];
  /** Default filters */
  filters?: ReportFilter[];
  /** Target/threshold lines */
  targets?: ReportTarget[];
  /** Default time period */
  defaultPeriod: ReportPeriod;
  /** Supported export formats */
  outputFormats: OutputFormat[];
  /** Default schedule configuration */
  scheduleConfig?: ScheduleConfig;
  /** Entity schemas this report binds to */
  entityBindings?: string[];
  /** Industry verticals where this report is most relevant */
  industryRelevance: string[];
  /** Compliance frameworks this report supports */
  complianceRelevance?: string[];
  /** Implementation complexity */
  estimatedComplexity: 'simple' | 'moderate' | 'complex';
}
