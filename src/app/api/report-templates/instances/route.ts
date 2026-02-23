import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { customizeTemplate } from '@/lib/report-templates/services/report-bridge';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const templateId = searchParams.get('templateId');

  const { data: userData } = await supabase
    .from('users')
    .select('organization_id')
    .eq('id', user.id)
    .single();

  const orgId = userData?.organization_id ?? user.user_metadata?.organization_id;
  if (!orgId) return NextResponse.json({ error: 'No organization' }, { status: 400 });

  let query = supabase
    .from('report_template_instances')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });

  if (templateId) {
    query = query.eq('template_id', templateId);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ instances: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { templateId, scope, scopeTargetId, overrides, lockedFields } = body;

  if (!templateId || !scope) {
    return NextResponse.json({ error: 'templateId and scope are required' }, { status: 400 });
  }

  const { data: userData } = await supabase
    .from('users')
    .select('organization_id')
    .eq('id', user.id)
    .single();

  const orgId = userData?.organization_id ?? user.user_metadata?.organization_id;
  if (!orgId) return NextResponse.json({ error: 'No organization' }, { status: 400 });

  const instance = await customizeTemplate(supabase, {
    templateId,
    organizationId: orgId,
    scope,
    scopeTargetId,
    overrides: overrides ?? {},
    lockedFields,
    userId: user.id,
  });

  if (!instance) {
    return NextResponse.json({ error: 'Failed to customize template' }, { status: 500 });
  }

  return NextResponse.json(instance, { status: 201 });
}
