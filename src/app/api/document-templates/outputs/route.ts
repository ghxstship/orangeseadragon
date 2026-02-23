import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, serverError, supabaseError } from '@/lib/api/response';
import { captureError } from '@/lib/observability';

/**
 * GET /api/document-templates/outputs
 * List generated document outputs for the current organization.
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requirePolicy('entity.read');
    if (auth.error) return auth.error;
    const { supabase, membership } = auth;

    const { searchParams } = new URL(request.url);
    const definitionId = searchParams.get('definition_id');
    const entityType = searchParams.get('entity_type');
    const entityId = searchParams.get('entity_id');
    const status = searchParams.get('status');
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '25', 10), 100);
    const offset = parseInt(searchParams.get('offset') ?? '0', 10);

    let query = supabase
      .from('document_template_outputs')
      .select('*', { count: 'exact' })
      .eq('organization_id', membership.organization_id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (definitionId) query = query.eq('definition_id', definitionId);
    if (entityType) query = query.eq('entity_type', entityType);
    if (entityId) query = query.eq('entity_id', entityId);
    if (status) query = query.eq('status', status);

    const { data, count, error } = await query;
    if (error) return supabaseError(error);

    return apiSuccess(data ?? [], { total: count ?? 0, limit, offset });
  } catch (err) {
    captureError(err, 'api.document-templates.outputs.get.error');
    return serverError('Failed to fetch document outputs');
  }
}
