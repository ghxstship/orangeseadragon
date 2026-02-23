import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiCreated, badRequest, serverError } from '@/lib/api/response';
import { captureError } from '@/lib/observability';
import { generateDocument } from '@/lib/document-templates/services/template-bridge';

/**
 * POST /api/document-templates/generate
 * Generate a document from a template definition with cascade resolution.
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await requirePolicy('entity.create');
    if (auth.error) return auth.error;
    const { supabase, user, membership } = auth;

    const body = await request.json();
    const {
      definitionId,
      entityType,
      entityId,
      title,
      variableOverrides,
      outputFormat,
      departmentId,
      teamId,
    } = body;

    if (!definitionId) return badRequest('definitionId is required');

    const result = await generateDocument(supabase, {
      definitionId,
      organizationId: membership.organization_id,
      userId: user.id,
      departmentId,
      teamId,
      entityType,
      entityId,
      title,
      variableOverrides,
      outputFormat,
    });

    if (!result.success) {
      return badRequest(result.error ?? 'Failed to generate document');
    }

    return apiCreated({
      outputId: result.outputId,
      html: result.html,
      resolved: result.resolved,
    });
  } catch (err) {
    captureError(err, 'api.document-templates.generate.error');
    return serverError('Failed to generate document');
  }
}
