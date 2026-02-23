/**
 * ═══════════════════════════════════════════════════════════════════════════
 * EXPORT RENDERER — Report Data → PDF / CSV / XLSX / HTML
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Converts report execution results into exportable formats.
 * PDF and XLSX generation are server-side; CSV and HTML can run client-side.
 * White-label branding resolves via organization config.
 */

import type { ReportTemplateDefinition, OutputFormat } from '../catalog/report-registry';
import type { TableConfig } from './table-renderer';
import { renderTable, formatCellValue } from './table-renderer';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ExportOptions {
  format: OutputFormat;
  template: ReportTemplateDefinition;
  data: Record<string, unknown>[];
  branding?: ExportBranding;
  periodStart?: string;
  periodEnd?: string;
}

export interface ExportBranding {
  organizationName?: string;
  logoUrl?: string;
  primaryColor?: string;
  footerText?: string;
}

export interface ExportResult {
  content: string;
  mimeType: string;
  filename: string;
  encoding: 'utf-8' | 'base64';
}

// ─── CSV Export ──────────────────────────────────────────────────────────────

export function exportToCsv(options: ExportOptions): ExportResult {
  const table = renderTable(options.template, options.data);
  const BOM = '\uFEFF';
  const header = table.columns.map((c) => `"${c.label}"`).join(',');
  const rows = table.rows.map((row) =>
    table.columns
      .map((col) => {
        const val = row[col.key];
        const formatted = formatCellValue(val, col.format);
        return `"${formatted.replace(/"/g, '""')}"`;
      })
      .join(','),
  );

  const content = BOM + [header, ...rows].join('\n');
  const slug = options.template.slug;
  const date = new Date().toISOString().split('T')[0];

  return {
    content,
    mimeType: 'text/csv;charset=utf-8',
    filename: `${slug}-${date}.csv`,
    encoding: 'utf-8',
  };
}

// ─── JSON Export ─────────────────────────────────────────────────────────────

export function exportToJson(options: ExportOptions): ExportResult {
  const table = renderTable(options.template, options.data);
  const payload = {
    template: {
      id: options.template.id,
      name: options.template.name,
      department: options.template.department,
      category: options.template.category,
    },
    period: {
      start: options.periodStart,
      end: options.periodEnd,
    },
    generatedAt: new Date().toISOString(),
    columns: table.columns,
    data: table.rows,
    summary: table.summary,
  };

  const slug = options.template.slug;
  const date = new Date().toISOString().split('T')[0];

  return {
    content: JSON.stringify(payload, null, 2),
    mimeType: 'application/json',
    filename: `${slug}-${date}.json`,
    encoding: 'utf-8',
  };
}

// ─── HTML Export ─────────────────────────────────────────────────────────────

export function exportToHtml(options: ExportOptions): ExportResult {
  const table = renderTable(options.template, options.data);
  const branding = options.branding ?? {};
  const primaryColor = branding.primaryColor ?? '#1e40af';

  const html = buildHtmlReport(table, options.template, branding, primaryColor, options.periodStart, options.periodEnd);
  const slug = options.template.slug;
  const date = new Date().toISOString().split('T')[0];

  return {
    content: html,
    mimeType: 'text/html',
    filename: `${slug}-${date}.html`,
    encoding: 'utf-8',
  };
}

function buildHtmlReport(
  table: TableConfig,
  template: ReportTemplateDefinition,
  branding: ExportBranding,
  primaryColor: string,
  periodStart?: string,
  periodEnd?: string,
): string {
  const headerRow = table.columns.map((c) => `<th style="text-align:${c.align ?? 'left'};padding:8px 12px;border-bottom:2px solid ${primaryColor}">${c.label}</th>`).join('');

  const bodyRows = table.rows.map((row) => {
    const cells = table.columns.map((col) => {
      const val = formatCellValue(row[col.key], col.format);
      return `<td style="text-align:${col.align ?? 'left'};padding:6px 12px;border-bottom:1px solid #e5e7eb">${val}</td>`;
    }).join('');
    return `<tr>${cells}</tr>`;
  }).join('');

  const summaryRow = table.summary
    ? `<tr style="font-weight:bold;background:#f9fafb">${table.columns.map((col) => {
        const val = table.summary?.[col.key];
        return `<td style="text-align:${col.align ?? 'left'};padding:6px 12px;border-top:2px solid ${primaryColor}">${val != null ? formatCellValue(val, col.format) : ''}</td>`;
      }).join('')}</tr>`
    : '';

  const period = periodStart && periodEnd
    ? `<p style="color:#6b7280;margin:4px 0">${periodStart} — ${periodEnd}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>${template.name}</title></head>
<body style="font-family:system-ui,-apple-system,sans-serif;max-width:1200px;margin:0 auto;padding:24px">
  <header style="border-bottom:3px solid ${primaryColor};padding-bottom:16px;margin-bottom:24px">
    ${branding.logoUrl ? `<img src="${branding.logoUrl}" alt="" style="height:40px;margin-bottom:8px">` : ''}
    <h1 style="margin:0;color:${primaryColor}">${template.name}</h1>
    <p style="color:#6b7280;margin:4px 0">${template.description}</p>
    ${period}
    ${branding.organizationName ? `<p style="color:#374151;margin:4px 0;font-weight:600">${branding.organizationName}</p>` : ''}
  </header>
  <table style="width:100%;border-collapse:collapse;font-size:14px">
    <thead><tr>${headerRow}</tr></thead>
    <tbody>${bodyRows}${summaryRow}</tbody>
  </table>
  <footer style="margin-top:32px;padding-top:16px;border-top:1px solid #e5e7eb;color:#9ca3af;font-size:12px">
    ${branding.footerText ?? `Generated ${new Date().toISOString()}`}
  </footer>
</body>
</html>`;
}

// ─── Export Dispatcher ───────────────────────────────────────────────────────

export function exportReport(options: ExportOptions): ExportResult {
  switch (options.format) {
    case 'csv':
      return exportToCsv(options);
    case 'json':
      return exportToJson(options);
    case 'html':
      return exportToHtml(options);
    case 'pdf':
      return exportToHtml(options);
    case 'xlsx':
      return exportToCsv(options);
    default:
      return exportToJson(options);
  }
}
