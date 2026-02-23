import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveReportCascade } from '@/lib/report-templates/cascade/resolver';
import { getReportTemplateById } from '@/lib/report-templates/catalog';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: instance, error: instanceError } = await supabase
    .from('report_template_instances')
    .select('*')
    .eq('id', id)
    .single();

  if (instanceError || !instance) {
    return NextResponse.json({ error: 'Instance not found' }, { status: 404 });
  }

  const { data: userData } = await supabase
    .from('users')
    .select('organization_id')
    .eq('id', user.id)
    .single();

  const orgId = userData?.organization_id ?? user.user_metadata?.organization_id;
  if (!orgId) return NextResponse.json({ error: 'No organization' }, { status: 400 });

  const { data: allInstances } = await supabase
    .from('report_template_instances')
    .select('*')
    .eq('organization_id', orgId)
    .eq('template_id', instance.template_id);

  const template = getReportTemplateById(instance.template_id);
  if (!template) {
    return NextResponse.json({ error: 'Template definition not found' }, { status: 404 });
  }

  const mappedInstances = (allInstances ?? []).map((row) => ({
    id: row.id,
    templateId: row.template_id,
    organizationId: row.organization_id,
    scope: row.scope as 'individual' | 'team' | 'department' | 'organization' | 'system',
    scopeTargetId: row.scope_target_id || undefined,
    overrides: (row.overrides ?? {}) as Record<string, unknown>,
    lockedFields: (row.locked_fields ?? []) as unknown as import('@/lib/report-templates/cascade/types').FieldLock[],
    createdBy: row.created_by,
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? new Date().toISOString(),
  }));

  const resolved = resolveReportCascade({
    template,
    instances: mappedInstances,
    userContext: {
      userId: user.id,
      organizationId: orgId,
    },
  });

  return NextResponse.json(resolved);
}
