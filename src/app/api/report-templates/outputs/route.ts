import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getReportOutputs } from '@/lib/report-templates/services/report-bridge';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const templateId = searchParams.get('templateId') ?? undefined;
  const limit = searchParams.get('limit') ? Number(searchParams.get('limit')) : 50;

  const { data: userData } = await supabase
    .from('users')
    .select('organization_id')
    .eq('id', user.id)
    .single();

  const orgId = userData?.organization_id ?? user.user_metadata?.organization_id;
  if (!orgId) return NextResponse.json({ error: 'No organization' }, { status: 400 });

  const outputs = await getReportOutputs(supabase, {
    organizationId: orgId,
    templateId,
    limit,
  });

  return NextResponse.json({ outputs });
}
