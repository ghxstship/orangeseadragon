import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, serverError } from '@/lib/api/response';
import { captureError } from '@/lib/observability';
import {
  ALL_DOCUMENT_TEMPLATES,
  filterTemplates,
  getTemplateCountByDepartment,
  getTemplateCountByCategory,
  TEMPLATE_DEPARTMENTS,
  CATEGORY_LABELS,
  type TemplateDepartment,
  type TemplateCategory,
  type ReadinessStatus,
  type OutputFormat,
} from '@/lib/document-templates/catalog';

/**
 * GET /api/document-templates/catalog
 * Browse the full template catalog with optional filters.
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requirePolicy('entity.read');
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const department = searchParams.get('department') as TemplateDepartment | null;
    const category = searchParams.get('category') as TemplateCategory | null;
    const readinessStatus = searchParams.get('readiness') as ReadinessStatus | null;
    const outputFormat = searchParams.get('format') as OutputFormat | null;
    const entityBinding = searchParams.get('entity') ?? undefined;
    const search = searchParams.get('search') ?? undefined;
    const tags = searchParams.get('tags')?.split(',').filter(Boolean) ?? undefined;
    const includeMeta = searchParams.get('meta') === 'true';

    const templates = filterTemplates({
      department: department ?? undefined,
      category: category ?? undefined,
      readinessStatus: readinessStatus ?? undefined,
      outputFormat: outputFormat ?? undefined,
      entityBinding,
      search,
      tags,
    });

    const meta = includeMeta
      ? {
          total: ALL_DOCUMENT_TEMPLATES.length,
          filtered: templates.length,
          departments: TEMPLATE_DEPARTMENTS,
          departmentCounts: getTemplateCountByDepartment(),
          categoryCounts: getTemplateCountByCategory(),
          categoryLabels: CATEGORY_LABELS,
        }
      : { total: ALL_DOCUMENT_TEMPLATES.length, filtered: templates.length };

    return apiSuccess(templates, meta);
  } catch (err) {
    captureError(err, 'api.document-templates.catalog.error');
    return serverError('Failed to fetch template catalog');
  }
}
