import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, apiPaginated } from '@/lib/api/response';
import {
  filterPlugins,
  DEPARTMENTS,
  AI_AUTOMATION_LABELS,
  TURNKEY_LABELS,
} from '@/lib/workflows/catalog';
import { getCatalogStats } from '@/lib/workflows/catalog/template-bridge';
import type { PluginDepartment, AiAutomationType, TurnkeyStatus } from '@/lib/workflows/catalog';

/**
 * GET /api/workflows/catalog
 *
 * Browse the workflow plugin catalog with filtering, search, and pagination.
 *
 * Query params:
 *   department  — filter by department
 *   aiType      — filter by AI automation type
 *   turnkey     — filter by turnkey status (ready | needs_integration | custom_build)
 *   search      — full-text search across name, description, tags
 *   tags        — comma-separated tag filter
 *   triggerType — filter by trigger type
 *   page        — page number (default 1)
 *   pageSize    — results per page (default 24)
 *   stats       — if "true", include catalog stats in meta
 */
export async function GET(request: NextRequest) {
  const auth = await requirePolicy('entity.read');
  if (auth.error) return auth.error;

  const params = request.nextUrl.searchParams;

  const department = params.get('department') as PluginDepartment | null;
  const aiType = params.get('aiType') as AiAutomationType | null;
  const turnkey = params.get('turnkey') as TurnkeyStatus | null;
  const search = params.get('search') || undefined;
  const tags = params.get('tags')?.split(',').filter(Boolean) || undefined;
  const triggerType = params.get('triggerType') as 'manual' | 'schedule' | 'event' | 'webhook' | 'condition' | null;
  const includeStats = params.get('stats') === 'true';
  const page = Math.max(1, parseInt(params.get('page') || '1'));
  const pageSize = Math.min(100, Math.max(1, parseInt(params.get('pageSize') || '24')));

  const filtered = filterPlugins({
    department: department || undefined,
    aiAutomationType: aiType || undefined,
    turnkeyStatus: turnkey || undefined,
    search,
    tags,
    triggerType: triggerType || undefined,
  });

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const paged = filtered.slice(start, start + pageSize);

  if (includeStats) {
    const stats = getCatalogStats();
    return apiSuccess(paged, {
      page,
      limit: pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
      hasMore: page * pageSize < total,
      stats,
      departments: DEPARTMENTS,
      aiTypes: AI_AUTOMATION_LABELS,
      turnkeyLabels: TURNKEY_LABELS,
    });
  }

  return apiPaginated(paged, { page, limit: pageSize, total });
}
