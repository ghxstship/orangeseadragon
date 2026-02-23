/**
 * ═══════════════════════════════════════════════════════════════════════════
 * TABLE RENDERER — Resolved Report → Table Configuration
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Converts resolved report data into table-ready configuration with
 * column definitions, formatting, sorting, and summary rows.
 */

import type { ReportTemplateDefinition } from '../catalog/report-registry';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface TableColumn {
  key: string;
  label: string;
  format?: 'currency' | 'percentage' | 'number' | 'hours' | 'days' | 'count' | 'text' | 'date';
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  width?: number;
}

export interface TableConfig {
  columns: TableColumn[];
  rows: Record<string, unknown>[];
  summary?: Record<string, unknown>;
  sortField?: string;
  sortDirection?: 'asc' | 'desc';
  title: string;
}

// ─── Table Renderer ──────────────────────────────────────────────────────────

export function renderTable(
  template: ReportTemplateDefinition,
  data: Record<string, unknown>[],
): TableConfig {
  const columns: TableColumn[] = [];

  for (const dim of template.dimensions) {
    columns.push({
      key: dim.field,
      label: dim.label,
      format: 'text',
      align: 'left',
      sortable: true,
    });
  }

  for (const metric of template.metrics) {
    columns.push({
      key: metric.key,
      label: metric.label,
      format: metric.format ?? 'number',
      align: 'right',
      sortable: true,
    });
  }

  const rows = data.map((row) => {
    const mapped: Record<string, unknown> = {};
    for (const col of columns) {
      mapped[col.key] = row[col.key] ?? row[col.key.replace(/([A-Z])/g, '_$1').toLowerCase()] ?? '';
    }
    return mapped;
  });

  const summary = computeSummary(template, rows);

  const sortDim = template.dimensions.find((d) => d.sortDirection);

  return {
    columns,
    rows,
    summary,
    sortField: sortDim?.field,
    sortDirection: sortDim?.sortDirection,
    title: template.name,
  };
}

// ─── Summary Row ─────────────────────────────────────────────────────────────

function computeSummary(
  template: ReportTemplateDefinition,
  rows: Record<string, unknown>[],
): Record<string, unknown> {
  const summary: Record<string, unknown> = {};

  for (const metric of template.metrics) {
    const values = rows
      .map((r) => Number(r[metric.key]))
      .filter((v) => !isNaN(v));

    if (values.length === 0) {
      summary[metric.key] = 0;
      continue;
    }

    switch (metric.aggregation) {
      case 'sum':
        summary[metric.key] = values.reduce((a, b) => a + b, 0);
        break;
      case 'avg':
        summary[metric.key] = values.reduce((a, b) => a + b, 0) / values.length;
        break;
      case 'count':
        summary[metric.key] = values.length;
        break;
      case 'min':
        summary[metric.key] = Math.min(...values);
        break;
      case 'max':
        summary[metric.key] = Math.max(...values);
        break;
      case 'median': {
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        summary[metric.key] = sorted.length % 2 !== 0
          ? sorted[mid]
          : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
        break;
      }
      case 'distinct_count':
        summary[metric.key] = new Set(values).size;
        break;
    }
  }

  return summary;
}

// ─── Formatting Helpers ──────────────────────────────────────────────────────

export function formatCellValue(
  value: unknown,
  format?: TableColumn['format'],
): string {
  if (value == null || value === '') return '—';
  const num = Number(value);

  switch (format) {
    case 'currency':
      return isNaN(num) ? String(value) : new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(num);
    case 'percentage':
      return isNaN(num) ? String(value) : `${(num * 100).toFixed(1)}%`;
    case 'number':
      return isNaN(num) ? String(value) : new Intl.NumberFormat(undefined).format(num);
    case 'hours':
      return isNaN(num) ? String(value) : `${num.toFixed(1)}h`;
    case 'days':
      return isNaN(num) ? String(value) : `${num.toFixed(0)}d`;
    case 'count':
      return isNaN(num) ? String(value) : new Intl.NumberFormat(undefined).format(Math.round(num));
    case 'date':
      return value instanceof Date ? value.toLocaleDateString() : String(value);
    default:
      return String(value);
  }
}
