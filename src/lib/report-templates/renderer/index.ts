/**
 * Report Template Renderer — Barrel Export
 */

export { renderChart, isStackableChart, isPieChart, isTableChart, getRecommendedChartTypes } from './chart-renderer';
export type { ChartConfig, ChartDataPoint, ChartSeries } from './chart-renderer';

export { renderTable, formatCellValue } from './table-renderer';
export type { TableConfig, TableColumn } from './table-renderer';

export { exportReport, exportToCsv, exportToJson, exportToHtml } from './export-renderer';
export type { ExportOptions, ExportBranding, ExportResult } from './export-renderer';

export { aggregate, resolveMetric, resolveAllMetrics } from './metric-resolver';
export type { ResolvedMetric, ResolvedTarget, MetricTrend } from './metric-resolver';
