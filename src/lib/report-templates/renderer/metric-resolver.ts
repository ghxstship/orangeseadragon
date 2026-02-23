/**
 * ═══════════════════════════════════════════════════════════════════════════
 * METRIC RESOLVER — Raw Data → Aggregated Metric Values
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Computes metric values from raw row data according to the metric
 * definitions in a report template. Supports all aggregation functions
 * and target/threshold evaluation.
 */

import type {
  ReportMetric,
  ReportTarget,
  AggregationFunction,
} from '../catalog/report-registry';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ResolvedMetric {
  key: string;
  label: string;
  value: number;
  formattedValue: string;
  format?: string;
  target?: ResolvedTarget;
  trend?: MetricTrend;
}

export interface ResolvedTarget {
  value: number;
  label?: string;
  color?: string;
  status: 'above' | 'below' | 'at';
  percentOfTarget: number;
}

export interface MetricTrend {
  direction: 'up' | 'down' | 'flat';
  percentChange: number;
  previousValue: number;
}

// ─── Aggregation ─────────────────────────────────────────────────────────────

export function aggregate(
  values: number[],
  fn: AggregationFunction,
): number {
  if (values.length === 0) return 0;

  switch (fn) {
    case 'sum':
      return values.reduce((a, b) => a + b, 0);
    case 'avg':
      return values.reduce((a, b) => a + b, 0) / values.length;
    case 'count':
      return values.length;
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
    case 'median': {
      const sorted = [...values].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 !== 0
        ? (sorted[mid] ?? 0)
        : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
    }
    case 'distinct_count':
      return new Set(values).size;
    default:
      return 0;
  }
}

// ─── Metric Resolution ──────────────────────────────────────────────────────

export function resolveMetric(
  metric: ReportMetric,
  data: Record<string, unknown>[],
  targets?: ReportTarget[],
  previousData?: Record<string, unknown>[],
): ResolvedMetric {
  const values = data
    .map((row) => Number(row[metric.field]))
    .filter((v) => !isNaN(v));

  const value = aggregate(values, metric.aggregation);

  const target = targets?.find((t) => t.metricKey === metric.key);
  let resolvedTarget: ResolvedTarget | undefined;
  if (target) {
    const percentOfTarget = target.value !== 0 ? (value / target.value) * 100 : 0;
    resolvedTarget = {
      value: target.value,
      label: target.label,
      color: target.color,
      status: value > target.value ? 'above' : value < target.value ? 'below' : 'at',
      percentOfTarget,
    };
  }

  let trend: MetricTrend | undefined;
  if (previousData && previousData.length > 0) {
    const prevValues = previousData
      .map((row) => Number(row[metric.field]))
      .filter((v) => !isNaN(v));
    const prevValue = aggregate(prevValues, metric.aggregation);
    const percentChange = prevValue !== 0 ? ((value - prevValue) / prevValue) * 100 : 0;
    trend = {
      direction: percentChange > 0.5 ? 'up' : percentChange < -0.5 ? 'down' : 'flat',
      percentChange,
      previousValue: prevValue,
    };
  }

  return {
    key: metric.key,
    label: metric.label,
    value,
    formattedValue: formatMetricValue(value, metric.format),
    format: metric.format,
    target: resolvedTarget,
    trend,
  };
}

// ─── Batch Resolution ────────────────────────────────────────────────────────

export function resolveAllMetrics(
  metrics: ReportMetric[],
  data: Record<string, unknown>[],
  targets?: ReportTarget[],
  previousData?: Record<string, unknown>[],
): ResolvedMetric[] {
  return metrics.map((m) => resolveMetric(m, data, targets, previousData));
}

// ─── Formatting ──────────────────────────────────────────────────────────────

function formatMetricValue(value: number, format?: string): string {
  switch (format) {
    case 'currency':
      return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(value);
    case 'percentage':
      return `${(value * 100).toFixed(1)}%`;
    case 'hours':
      return `${value.toFixed(1)}h`;
    case 'days':
      return `${value.toFixed(0)}d`;
    case 'count':
      return new Intl.NumberFormat(undefined).format(Math.round(value));
    case 'number':
    default:
      return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
  }
}
