import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, apiNoContent, badRequest, notFound } from '@/lib/api/response';
import {
  getInstalledPluginByWorkflowId,
  uninstallPlugin,
  togglePlugin,
} from '@/lib/workflows/catalog/template-bridge';

/**
 * GET /api/workflows/plugins/[id]
 *
 * Get details of an installed plugin by workflow ID.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requirePolicy('entity.read');
  if (auth.error) return auth.error;

  const { id } = await params;
  const installed = await getInstalledPluginByWorkflowId(id);

  if (!installed) {
    return notFound('Installed plugin');
  }

  return apiSuccess(installed);
}

/**
 * PATCH /api/workflows/plugins/[id]
 *
 * Update an installed plugin (toggle active/inactive).
 *
 * Body: { active?: boolean }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requirePolicy('entity.write');
  if (auth.error) return auth.error;

  const { id } = await params;
  const body = await request.json();

  if (typeof body.active === 'boolean') {
    const result = await togglePlugin(id, body.active);
    if (!result.success) {
      return badRequest(result.error || 'Failed to toggle plugin');
    }
  }

  const updated = await getInstalledPluginByWorkflowId(id);
  return apiSuccess(updated);
}

/**
 * DELETE /api/workflows/plugins/[id]
 *
 * Uninstall a workflow plugin.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requirePolicy('entity.write');
  if (auth.error) return auth.error;

  const { id } = await params;
  const result = await uninstallPlugin(id);

  if (!result.success) {
    return badRequest(result.error || 'Failed to uninstall plugin');
  }

  return apiNoContent();
}
