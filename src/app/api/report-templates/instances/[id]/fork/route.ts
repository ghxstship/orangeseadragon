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
  const { name, scope } = body;

  const { data: source, error: sourceError } = await supabase
    .from('report_template_instances')
    .select('*')
    .eq('id', id)
    .single();

  if (sourceError || !source) {
    return NextResponse.json({ error: 'Source instance not found' }, { status: 404 });
  }

  const sourceOverrides = (source.overrides ?? {}) as Record<string, unknown>;
  const forkedOverrides = {
    ...sourceOverrides,
    displayName: name ?? ((sourceOverrides.displayName as string) ?? 'Report') + ' (Fork)',
  };

  const { data: forked, error: forkError } = await supabase
    .from('report_template_instances')
    .insert({
      template_id: source.template_id,
      organization_id: source.organization_id,
      scope: scope ?? 'individual',
      scope_target_id: user.id,
      overrides: forkedOverrides,
      locked_fields: [],
      created_by: user.id,
    })
    .select()
    .single();

  if (forkError) return NextResponse.json({ error: forkError.message }, { status: 500 });

  return NextResponse.json(forked, { status: 201 });
}
