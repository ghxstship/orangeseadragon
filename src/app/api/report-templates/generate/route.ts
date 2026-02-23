import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateReport } from '@/lib/report-templates/services/report-bridge';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { templateId, periodStart, periodEnd, instanceId } = body;

  if (!templateId) {
    return NextResponse.json({ error: 'templateId is required' }, { status: 400 });
  }

  const { data: userData } = await supabase
    .from('users')
    .select('organization_id, department')
    .eq('id', user.id)
    .single();

  const orgId = userData?.organization_id ?? user.user_metadata?.organization_id;
  if (!orgId) return NextResponse.json({ error: 'No organization' }, { status: 400 });

  const output = await generateReport(supabase, {
    templateId,
    organizationId: orgId,
    userId: user.id,
    departmentId: userData?.department ?? undefined,
    periodStart,
    periodEnd,
    instanceId,
  });

  if (!output) {
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }

  return NextResponse.json(output, { status: 201 });
}
