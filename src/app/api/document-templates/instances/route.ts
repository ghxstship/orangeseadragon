import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, apiCreated, badRequest, serverError, supabaseError } from '@/lib/api/response';
import { captureError } from '@/lib/observability';
import { customizeTemplate } from '@/lib/document-templates/services/template-bridge';

/**
 * GET /api/document-templates/instances
 * List template instances (overrides) for the current organization.
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await requirePolicy('entity.read');
    if (auth.error) return auth.error;
    const { supabase, membership } = auth;

    const { searchParams } = new URL(request.url);
    const definitionId = searchParams.get('definition_id');
    const scope = searchParams.get('scope');

    let query = supabase
      .from('document_template_instances')
      .select('*', { count: 'exact' })
      .eq('organization_id', membership.organization_id)
      .order('created_at', { ascending: false });

    if (definitionId) query = query.eq('definition_id', definitionId);
    if (scope) query = query.eq('scope', scope);

    const { data, count, error } = await query;
    if (error) return supabaseError(error);

    return apiSuccess(data ?? [], { total: count ?? 0 });
  } catch (err) {
    captureError(err, 'api.document-templates.instances.get.error');
    return serverError('Failed to fetch template instances');
  }
}

/**
 * POST /api/document-templates/instances
 * Create or update a template instance (customize a template at a given scope).
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requirePolicy('entity.create');
    if (auth.error) return auth.error;
    const { supabase, user, membership } = auth;

    const body = await request.json();
    const { definitionId, scope, scopeId, nameOverride, contentOverrides, variableOverrides, stylingOverrides, approvalOverrides, lockedFields } = body;

    if (!definitionId) return badRequest('definitionId is required');
    if (!scope) return badRequest('scope is required');

    const result = await customizeTemplate(supabase, {
      definitionId,
      organizationId: membership.organization_id,
      scope,
      scopeId: scopeId ?? null,
      userId: user.id,
      nameOverride,
      contentOverrides,
      variableOverrides,
      stylingOverrides,
      approvalOverrides,
      lockedFields,
    });

    if (!result.success) {
      return badRequest(result.error ?? 'Failed to customize template');
    }

    return apiCreated({ instanceId: result.instanceId });
  } catch (err) {
    captureError(err, 'api.document-templates.instances.post.error');
    return serverError('Failed to customize template');
  }
}
