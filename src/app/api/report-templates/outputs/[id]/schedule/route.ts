import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { frequency, format, recipients } = body;

  if (!frequency) {
    return NextResponse.json({ error: 'frequency is required' }, { status: 400 });
  }

  const { data: output, error: outputError } = await supabase
    .from('report_template_outputs')
    .select('instance_id, organization_id, template_id')
    .eq('id', id)
    .single();

  if (outputError || !output) {
    return NextResponse.json({ error: 'Output not found' }, { status: 404 });
  }

  const instanceId = output.instance_id;
  if (!instanceId) {
    return NextResponse.json({ error: 'No instance associated with this output' }, { status: 400 });
  }

  const { data: updated, error: updateError } = await supabase
    .from('report_template_instances')
    .update({
      schedule_overrides: {
        frequency,
        format: format ?? 'pdf',
        recipients: recipients ?? [],
        enabled: true,
        scheduledBy: user.id,
        scheduledAt: new Date().toISOString(),
      },
      updated_at: new Date().toISOString(),
    })
    .eq('id', instanceId)
    .select()
    .single();

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  return NextResponse.json({
    success: true,
    schedule: {
      instanceId,
      frequency,
      format: format ?? 'pdf',
      recipients: recipients ?? [],
    },
    instance: updated,
  });
}
