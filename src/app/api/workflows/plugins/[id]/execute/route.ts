import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, badRequest } from '@/lib/api/response';
import { executePlugin } from '@/lib/workflows/catalog/template-bridge';

/**
 * POST /api/workflows/plugins/[id]/execute
 *
 * Manually trigger execution of an installed plugin.
 *
 * Body: { triggerData?: Record<string, unknown> }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requirePolicy('entity.write');
  if (auth.error) return auth.error;

  const { id } = await params;

  let triggerData: Record<string, unknown> | undefined;
  try {
    const body = await request.json();
    triggerData = body.triggerData;
  } catch {
    // No body is fine for manual triggers
  }

  const result = await executePlugin(id, triggerData);

  if (!result.success) {
    return badRequest(result.error || 'Plugin execution failed');
  }

  return apiSuccess(result);
}
