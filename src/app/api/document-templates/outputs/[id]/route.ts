import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, badRequest, notFound, serverError, supabaseError } from '@/lib/api/response';
import { captureError } from '@/lib/observability';
import { approveOutput, markOutputSent, archiveOutput } from '@/lib/document-templates/services/template-bridge';

/**
 * GET /api/document-templates/outputs/[id]
 * Get a single document output by ID.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requirePolicy('entity.read');
    if (auth.error) return auth.error;
    const { supabase, membership } = auth;
    const { id } = await params;

    const { data, error } = await supabase
      .from('document_template_outputs')
      .select('*')
      .eq('id', id)
      .eq('organization_id', membership.organization_id)
      .single();

    if (error) return supabaseError(error);
    if (!data) return notFound('Document output');

    return apiSuccess(data);
  } catch (err) {
    captureError(err, 'api.document-templates.outputs.[id].get.error');
    return serverError('Failed to fetch document output');
  }
}

/**
 * PATCH /api/document-templates/outputs/[id]
 * Update output status (approve, send, archive).
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requirePolicy('entity.update');
    if (auth.error) return auth.error;
    const { supabase, user } = auth;
    const { id } = await params;

    const body = await request.json();
    const { action } = body;

    if (!action) return badRequest('action is required (approve | send | archive)');

    let result: { success: boolean; error?: string };

    switch (action) {
      case 'approve':
        result = await approveOutput(supabase, id, user.id);
        break;
      case 'send':
        result = await markOutputSent(supabase, id);
        break;
      case 'archive':
        result = await archiveOutput(supabase, id);
        break;
      default:
        return badRequest(`Unknown action: ${action}`);
    }

    if (!result.success) {
      return badRequest(result.error ?? 'Action failed');
    }

    return apiSuccess({ id, action, success: true });
  } catch (err) {
    captureError(err, 'api.document-templates.outputs.[id].patch.error');
    return serverError('Failed to update document output');
  }
}
