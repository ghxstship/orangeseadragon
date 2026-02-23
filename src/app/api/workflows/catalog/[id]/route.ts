import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, notFound } from '@/lib/api/response';
import { getPluginById } from '@/lib/workflows/catalog';

/**
 * GET /api/workflows/catalog/[id]
 *
 * Get a single plugin's full details from the catalog.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requirePolicy('entity.read');
  if (auth.error) return auth.error;

  const { id } = await params;
  const plugin = getPluginById(id);

  if (!plugin) {
    return notFound('Workflow plugin');
  }

  return apiSuccess(plugin);
}
