import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, supabaseError } from '@/lib/api/response';

/**
 * GET /api/workflows/plugins/[id]/runs
 *
 * Get execution history for an installed plugin (by workflow ID).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requirePolicy('entity.read');
  if (auth.error) return auth.error;
  const { supabase } = auth;

  const { id } = await params;
  const searchParams = request.nextUrl.searchParams;
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20')));

  const { data, error, count } = await supabase
    .from('workflow_runs')
    .select('*', { count: 'exact' })
    .eq('workflow_template_id', id)
    .order('started_at', { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);

  if (error) return supabaseError(error);

  return apiSuccess({
    runs: data || [],
    total: count || 0,
    page,
    pageSize,
  });
}
