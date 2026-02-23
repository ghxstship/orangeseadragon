import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, notFound, serverError } from '@/lib/api/response';
import { captureError } from '@/lib/observability';
import { getTemplateById, getTemplateBySlug, getTemplateByCatalogNumber } from '@/lib/document-templates/catalog';

/**
 * GET /api/document-templates/catalog/[id]
 * Get a single template definition by id, slug, or catalog number.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requirePolicy('entity.read');
    if (auth.error) return auth.error;

    const { id } = await params;

    // Try id first, then slug, then catalog number
    let template = getTemplateById(id);
    if (!template) template = getTemplateBySlug(id);
    if (!template) {
      const num = parseInt(id, 10);
      if (!isNaN(num)) template = getTemplateByCatalogNumber(num);
    }

    if (!template) {
      return notFound('Document template');
    }

    return apiSuccess(template);
  } catch (err) {
    captureError(err, 'api.document-templates.catalog.[id].error');
    return serverError('Failed to fetch template');
  }
}
