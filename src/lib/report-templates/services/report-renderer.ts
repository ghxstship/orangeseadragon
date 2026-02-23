/**
 * ═══════════════════════════════════════════════════════════════════════════
 * REPORT RENDERER — Definition → Executed Report
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Converts a ReportTemplateDefinition into an executable query,
 * fetches data from Supabase, and applies aggregation/grouping.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { ReportTemplateDefinition, ReportFilter, ReportPeriod } from '../catalog/report-registry';

/**
 * Narrow interface for the Supabase query chain returned by .from().select().
 * Used because template.dataSource is a dynamic string, so the typed client's
 * .from() cannot resolve a concrete table type. This avoids `any` while
 * covering only the filter/limit methods the renderer actually calls.
 */
interface DynamicQuery {
  eq(column: string, value: string | number | boolean): DynamicQuery;
  neq(column: string, value: string | number | boolean): DynamicQuery;
  gt(column: string, value: string | number): DynamicQuery;
  gte(column: string, value: string | number): DynamicQuery;
  lt(column: string, value: string | number): DynamicQuery;
  lte(column: string, value: string | number): DynamicQuery;
  in(column: string, values: string[] | number[]): DynamicQuery;
  ilike(column: string, pattern: string): DynamicQuery;
  limit(count: number): DynamicQuery;
  then: Promise<{ data: Record<string, unknown>[] | null; error: { message: string } | null }>['then'];
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ReportExecutionParams {
  template: ReportTemplateDefinition;
  supabase: SupabaseClient;
  organizationId: string;
  periodStart?: string;
  periodEnd?: string;
  period?: ReportPeriod;
  additionalFilters?: ReportFilter[];
  limit?: number;
}

export interface ReportExecutionResult {
  templateId: string;
  data: Record<string, unknown>[];
  metadata: {
    rowCount: number;
    executionMs: number;
    periodStart?: string;
    periodEnd?: string;
    generatedAt: string;
  };
}

// ─── Period Helpers ──────────────────────────────────────────────────────────

function getDefaultDateRange(period: ReportPeriod): { start: string; end: string } {
  const now = new Date();
  const end = now.toISOString();
  let start: Date;

  switch (period) {
    case 'day':
      start = new Date(now);
      start.setDate(start.getDate() - 1);
      break;
    case 'week':
      start = new Date(now);
      start.setDate(start.getDate() - 7);
      break;
    case 'month':
      start = new Date(now);
      start.setMonth(start.getMonth() - 1);
      break;
    case 'quarter':
      start = new Date(now);
      start.setMonth(start.getMonth() - 3);
      break;
    case 'fiscal_quarter':
      start = new Date(now);
      start.setMonth(start.getMonth() - 3);
      break;
    case 'year':
    case 'fiscal_year':
      start = new Date(now);
      start.setFullYear(start.getFullYear() - 1);
      break;
    default:
      start = new Date(now);
      start.setMonth(start.getMonth() - 1);
  }

  return { start: start.toISOString(), end };
}

// ─── Filter Application ──────────────────────────────────────────────────────

function applyFilter(query: DynamicQuery, filter: ReportFilter): DynamicQuery {
  switch (filter.operator) {
    case 'eq':
      return query.eq(filter.field, filter.value as string);
    case 'neq':
      return query.neq(filter.field, filter.value as string);
    case 'gt':
      return query.gt(filter.field, filter.value as string);
    case 'gte':
      return query.gte(filter.field, filter.value as string);
    case 'lt':
      return query.lt(filter.field, filter.value as string);
    case 'lte':
      return query.lte(filter.field, filter.value as string);
    case 'in':
      return query.in(filter.field, filter.value as string[]);
    case 'like':
      return query.ilike(filter.field, `%${filter.value}%`);
    default:
      return query;
  }
}

// ─── Executor ────────────────────────────────────────────────────────────────

export async function executeReport(params: ReportExecutionParams): Promise<ReportExecutionResult> {
  const {
    template,
    supabase,
    organizationId,
    period,
    additionalFilters,
    limit,
  } = params;

  const startTime = Date.now();
  const effectivePeriod = period ?? template.defaultPeriod;
  const dateRange = params.periodStart && params.periodEnd
    ? { start: params.periodStart, end: params.periodEnd }
    : getDefaultDateRange(effectivePeriod);

  // Skip execution for multi-source or dynamic data sources
  if (template.dataSource === 'multi-source' || template.dataSource === 'dynamic') {
    return {
      templateId: template.id,
      data: [],
      metadata: {
        rowCount: 0,
        executionMs: Date.now() - startTime,
        periodStart: dateRange.start,
        periodEnd: dateRange.end,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  // Build select columns from metrics and dimensions
  const selectFields: string[] = [];
  for (const dim of template.dimensions) {
    selectFields.push(dim.field);
  }
  for (const metric of template.metrics) {
    selectFields.push(metric.field);
  }

  let query = (supabase as SupabaseClient)
    .from(template.dataSource)
    .select(selectFields.join(','))
    .eq('organization_id', organizationId) as unknown as DynamicQuery;

  // Apply template default filters
  if (template.filters) {
    for (const filter of template.filters) {
      query = applyFilter(query, filter);
    }
  }

  // Apply additional user-provided filters
  if (additionalFilters) {
    for (const filter of additionalFilters) {
      query = applyFilter(query, filter);
    }
  }

  // Apply limit
  if (limit) {
    query = query.limit(limit);
  } else {
    query = query.limit(10000);
  }

  const { data, error } = await query;

  if (error) {
    console.error(`[ReportRenderer] Error executing report ${template.id}:`, error.message);
    return {
      templateId: template.id,
      data: [],
      metadata: {
        rowCount: 0,
        executionMs: Date.now() - startTime,
        periodStart: dateRange.start,
        periodEnd: dateRange.end,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  const rows = (data ?? []) as Record<string, unknown>[];

  return {
    templateId: template.id,
    data: rows,
    metadata: {
      rowCount: rows.length,
      executionMs: Date.now() - startTime,
      periodStart: dateRange.start,
      periodEnd: dateRange.end,
      generatedAt: new Date().toISOString(),
    },
  };
}

// ─── Aggregation Helper ──────────────────────────────────────────────────────

export function aggregateResults(
  data: Record<string, unknown>[],
  template: ReportTemplateDefinition,
): Record<string, unknown>[] {
  if (data.length === 0) return [];

  const groupDimensions = template.dimensions.filter((d) => d.groupBy);
  if (groupDimensions.length === 0) return data;

  // Group rows by dimension values
  const groups = new Map<string, Record<string, unknown>[]>();
  for (const row of data) {
    const key = groupDimensions.map((d) => String(row[d.field] ?? '')).join('||');
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }

  // Aggregate each group
  const result: Record<string, unknown>[] = [];
  for (const [, rows] of groups) {
    const aggregated: Record<string, unknown> = {};

    // Set dimension values from first row
    for (const dim of groupDimensions) {
      aggregated[dim.field] = rows[0]?.[dim.field];
    }

    // Compute metric aggregations
    for (const metric of template.metrics) {
      const values = rows
        .map((r) => Number(r[metric.field]))
        .filter((v) => !isNaN(v));

      switch (metric.aggregation) {
        case 'sum':
          aggregated[metric.key] = values.reduce((a, b) => a + b, 0);
          break;
        case 'avg':
          aggregated[metric.key] = values.length > 0
            ? values.reduce((a, b) => a + b, 0) / values.length
            : 0;
          break;
        case 'count':
          aggregated[metric.key] = rows.length;
          break;
        case 'min':
          aggregated[metric.key] = values.length > 0 ? Math.min(...values) : 0;
          break;
        case 'max':
          aggregated[metric.key] = values.length > 0 ? Math.max(...values) : 0;
          break;
        case 'median': {
          const sorted = [...values].sort((a, b) => a - b);
          const mid = Math.floor(sorted.length / 2);
          aggregated[metric.key] = sorted.length > 0
            ? sorted.length % 2 !== 0
              ? sorted[mid]
              : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
            : 0;
          break;
        }
        case 'distinct_count':
          aggregated[metric.key] = new Set(values).size;
          break;
      }
    }

    result.push(aggregated);
  }

  // Sort by first dimension's sort direction if specified
  const sortDim = groupDimensions.find((d) => d.sortDirection);
  if (sortDim) {
    const firstMetric = template.metrics[0];
    if (firstMetric) {
      result.sort((a, b) => {
        const aVal = Number(a[firstMetric.key] ?? 0);
        const bVal = Number(b[firstMetric.key] ?? 0);
        return sortDim.sortDirection === 'desc' ? bVal - aVal : aVal - bVal;
      });
    }
  }

  return result;
}
