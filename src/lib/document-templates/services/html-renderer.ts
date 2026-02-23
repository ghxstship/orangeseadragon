/**
 * Document Template HTML Renderer
 *
 * Renders resolved template content into HTML with variable interpolation,
 * layout application, and styling. Output can be consumed by PDF generation
 * or displayed directly in the browser.
 */

import type { DocumentTemplateDefinition, DocumentLayout } from '../catalog/template-registry';
import type { ResolvedTemplate } from '../cascade/types';

export interface RenderOptions {
  includePageBreaks?: boolean;
  includeHeaderFooter?: boolean;
  brandingHtml?: { header?: string; footer?: string; logo?: string };
  cssOverrides?: string;
}

export interface RenderedDocument {
  html: string;
  title: string;
  estimatedPages: number;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatVariable(value: unknown, type: string): string {
  if (value === null || value === undefined) return '<span class="dt-var-missing">[—]</span>';

  switch (type) {
    case 'currency':
      return typeof value === 'number'
        ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
        : String(value);
    case 'date':
      if (value instanceof Date) return value.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      if (typeof value === 'string') {
        const d = new Date(value);
        return isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      }
      return String(value);
    case 'number':
      return typeof value === 'number' ? new Intl.NumberFormat('en-US').format(value) : String(value);
    case 'boolean':
      return value ? 'Yes' : 'No';
    default:
      return escapeHtml(String(value));
  }
}

function interpolateVariables(
  content: string,
  variables: Record<string, unknown>,
  variableDefs: DocumentTemplateDefinition['contentSchema']['variables'],
): string {
  let result = content;
  const varTypeMap = new Map(variableDefs.map((v) => [v.key, v.type]));

  for (const [key, value] of Object.entries(variables)) {
    const type = varTypeMap.get(key) ?? 'text';
    const formatted = formatVariable(value, type);
    // Replace {{variable_key}} patterns
    result = result.replace(new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g'), formatted);
  }

  // Mark any remaining unresolved variables
  result = result.replace(/\{\{\s*(\w+)\s*\}\}/g, '<span class="dt-var-missing">[{{$1}}]</span>');

  return result;
}

function buildLayoutCss(layout: DocumentLayout): string {
  const { pageSize, orientation, margins } = layout;
  const sizes: Record<string, string> = {
    letter: '8.5in 11in',
    a4: '210mm 297mm',
    legal: '8.5in 14in',
  };

  return `
    @page {
      size: ${sizes[pageSize] || sizes.letter} ${orientation};
      margin: ${margins.top}pt ${margins.right}pt ${margins.bottom}pt ${margins.left}pt;
    }
    @media print {
      body { margin: 0; padding: 0; }
      .dt-page-break { page-break-before: always; }
    }
  `;
}

function buildBaseStyles(): string {
  return `
    * { box-sizing: border-box; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #1a1a1a;
      max-width: 100%;
    }
    .dt-document { max-width: 100%; }
    .dt-header {
      border-bottom: 2px solid #e5e7eb;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .dt-header h1 {
      font-size: 20pt;
      font-weight: 700;
      margin: 0 0 4px 0;
      color: #111827;
    }
    .dt-header .dt-subtitle {
      font-size: 10pt;
      color: #6b7280;
    }
    .dt-section {
      margin-bottom: 20px;
    }
    .dt-section-title {
      font-size: 13pt;
      font-weight: 600;
      color: #111827;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 4px;
      margin-bottom: 8px;
    }
    .dt-section-content {
      font-size: 11pt;
      line-height: 1.6;
    }
    .dt-footer {
      border-top: 1px solid #e5e7eb;
      padding-top: 12px;
      margin-top: 32px;
      font-size: 9pt;
      color: #9ca3af;
      display: flex;
      justify-content: space-between;
    }
    .dt-var-missing {
      background: #fef3c7;
      color: #92400e;
      padding: 0 4px;
      border-radius: 2px;
      font-style: italic;
    }
    .dt-logo { max-height: 48px; margin-bottom: 8px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 8px 0;
    }
    th, td {
      border: 1px solid #d1d5db;
      padding: 6px 10px;
      text-align: left;
      font-size: 10pt;
    }
    th { background: #f3f4f6; font-weight: 600; }
  `;
}

export function renderDocumentHtml(
  definition: DocumentTemplateDefinition,
  resolved: ResolvedTemplate,
  options: RenderOptions = {},
): RenderedDocument {
  const layout = definition.contentSchema.layout;
  const layoutCss = buildLayoutCss(layout);
  const baseCss = buildBaseStyles();
  const customCss = options.cssOverrides ?? '';

  // Build sections HTML
  const sectionsHtml = definition.contentSchema.sections
    .map((section) => {
      const rawContent = resolved.content[section.key] ?? section.defaultContent;
      const interpolated = interpolateVariables(
        rawContent,
        resolved.variables,
        definition.contentSchema.variables,
      );

      return `
        <div class="dt-section" data-section="${section.key}">
          <div class="dt-section-title">${escapeHtml(section.label)}</div>
          <div class="dt-section-content">${interpolated}</div>
        </div>
      `;
    })
    .join(options.includePageBreaks ? '\n<div class="dt-page-break"></div>\n' : '\n');

  // Build header
  const logoHtml = options.brandingHtml?.logo
    ? `<img src="${escapeHtml(options.brandingHtml.logo)}" class="dt-logo" alt="Logo" />`
    : '';
  const headerHtml = layout.header
    ? `<div class="dt-header">
        ${logoHtml}
        <h1>${escapeHtml(resolved.name)}</h1>
        <div class="dt-subtitle">${escapeHtml(definition.department)} — ${escapeHtml(definition.team)}</div>
        ${options.brandingHtml?.header ?? ''}
      </div>`
    : '';

  // Build footer
  const footerHtml = layout.footer
    ? `<div class="dt-footer">
        <span>${options.brandingHtml?.footer ?? ''}</span>
        ${layout.pageNumbers ? '<span class="dt-page-number"></span>' : ''}
      </div>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(resolved.name)}</title>
  <style>${layoutCss}${baseCss}${customCss}</style>
</head>
<body>
  <div class="dt-document">
    ${headerHtml}
    ${sectionsHtml}
    ${footerHtml}
  </div>
</body>
</html>`;

  return {
    html,
    title: resolved.name,
    estimatedPages: definition.estimatedPages,
  };
}
