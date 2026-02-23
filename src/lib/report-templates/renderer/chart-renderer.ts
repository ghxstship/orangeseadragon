/**
 * ═══════════════════════════════════════════════════════════════════════════
 * CHART RENDERER — Resolved Report → Chart Configuration
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Converts resolved report data into chart-ready configuration objects
 * compatible with Recharts / chart.js / any charting library.
 */

import type { ReportTemplateDefinition, ReportChartType } from '../catalog/report-registry';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ChartDataPoint {
  label: string;
  [key: string]: string | number;
}

export interface ChartConfig {
  type: ReportChartType;
  title: string;
  data: ChartDataPoint[];
  series: ChartSeries[];
  xAxis?: { key: string; label: string };
  yAxis?: { label: string; format?: string };
  colors?: string[];
  legend?: boolean;
}

export interface ChartSeries {
  key: string;
  label: string;
  color?: string;
  format?: string;
  stackId?: string;
}

// ─── Default Color Palette (tokenized) ───────────────────────────────────────

const DEFAULT_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(var(--chart-income))',
  'hsl(var(--chart-expense))',
  'hsl(var(--primary))',
];

// ─── Chart Renderer ──────────────────────────────────────────────────────────

export function renderChart(
  template: ReportTemplateDefinition,
  data: Record<string, unknown>[],
): ChartConfig {
  const primaryDimension = template.dimensions[0];
  const labelKey = primaryDimension?.field ?? 'label';

  const series: ChartSeries[] = template.metrics.map((metric, i) => ({
    key: metric.key,
    label: metric.label,
    color: metric.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length],
    format: metric.format,
  }));

  const chartData: ChartDataPoint[] = data.map((row) => {
    const point: ChartDataPoint = {
      label: String(row[labelKey] ?? ''),
    };
    for (const metric of template.metrics) {
      point[metric.key] = Number(row[metric.key] ?? row[metric.field] ?? 0);
    }
    return point;
  });

  return {
    type: template.chartType,
    title: template.name,
    data: chartData,
    series,
    xAxis: primaryDimension
      ? { key: labelKey, label: primaryDimension.label }
      : undefined,
    yAxis: series[0]
      ? { label: series[0].label, format: series[0].format }
      : undefined,
    colors: series.map((s) => s.color ?? DEFAULT_COLORS[0] ?? '#1e40af'),
    legend: series.length > 1,
  };
}

// ─── Chart Type Helpers ──────────────────────────────────────────────────────

export function isStackableChart(type: ReportChartType): boolean {
  return ['bar', 'horizontal-bar', 'area', 'stacked-area'].includes(type);
}

export function isPieChart(type: ReportChartType): boolean {
  return ['pie', 'donut'].includes(type);
}

export function isTableChart(type: ReportChartType): boolean {
  return ['table', 'kpi'].includes(type);
}

export function getRecommendedChartTypes(
  metricCount: number,
  dimensionCount: number,
): ReportChartType[] {
  if (metricCount === 1 && dimensionCount <= 1) {
    return ['bar', 'line', 'donut', 'kpi'];
  }
  if (metricCount > 1 && dimensionCount === 1) {
    return ['bar', 'stacked-area', 'combo', 'table'];
  }
  if (dimensionCount > 1) {
    return ['table', 'heatmap', 'treemap'];
  }
  return ['bar', 'line', 'table'];
}
