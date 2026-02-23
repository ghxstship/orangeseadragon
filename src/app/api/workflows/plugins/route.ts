import { NextRequest } from 'next/server';
import { requirePolicy } from '@/lib/api/guard';
import { apiSuccess, apiCreated, badRequest } from '@/lib/api/response';
import { installPlugin, getInstalledPlugins } from '@/lib/workflows/catalog/template-bridge';

/**
 * GET /api/workflows/plugins
 *
 * List installed workflow plugins for the current organization.
 */
export async function GET(_request: NextRequest) {
  const auth = await requirePolicy('entity.read');
  if (auth.error) return auth.error;
  const { user, supabase } = auth;

  const { data: userOrg } = await supabase
    .from('user_organizations')
    .select('organization_id')
    .eq('user_id', user.id)
    .single();

  const orgId = userOrg?.organization_id || user.user_metadata?.organization_id;
  if (!orgId) return badRequest('Organization not found');

  const installed = await getInstalledPlugins(orgId);
  return apiSuccess(installed);
}

/**
 * POST /api/workflows/plugins
 *
 * Install a workflow plugin.
 *
 * Body: { pluginId: string, config?: Record<string, unknown>, activate?: boolean }
 */
export async function POST(request: NextRequest) {
  const auth = await requirePolicy('entity.write');
  if (auth.error) return auth.error;
  const { user, supabase } = auth;

  const body = await request.json();
  const { pluginId, config, activate } = body;

  if (!pluginId) return badRequest('pluginId is required');

  const { data: userOrg } = await supabase
    .from('user_organizations')
    .select('organization_id')
    .eq('user_id', user.id)
    .single();

  const orgId = userOrg?.organization_id || user.user_metadata?.organization_id;
  if (!orgId) return badRequest('Organization not found');

  const result = await installPlugin({
    pluginId,
    organizationId: orgId,
    userId: user.id,
    config,
    activate,
  });

  if (!result.success) {
    return badRequest(result.error || 'Plugin installation failed');
  }

  return apiCreated(result);
}
