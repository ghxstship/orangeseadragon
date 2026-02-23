import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getReportTemplateById } from '@/lib/report-templates/catalog';
import { exportReport } from '@/lib/report-templates/renderer/export-renderer';
import type { OutputFormat } from '@/lib/report-templates/catalog/report-registry';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const format = (body.format ?? 'csv') as OutputFormat;

  const { data: output, error } = await supabase
    .from('report_template_outputs')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !output) {
    return NextResponse.json({ error: 'Output not found' }, { status: 404 });
  }

  const resultData = (output.result_data ?? []) as Record<string, unknown>[];
  const templateId = output.template_id;
  const template = getReportTemplateById(templateId);

  if (!template) {
    return NextResponse.json({ error: 'Template definition not found' }, { status: 404 });
  }

  const { data: orgData } = await supabase
    .from('organizations')
    .select('name')
    .eq('id', output.organization_id)
    .single();

  const result = exportReport({
    format,
    template,
    data: Array.isArray(resultData) ? resultData : [],
    branding: {
      organizationName: orgData?.name ?? undefined,
    },
  });

  return new NextResponse(result.content, {
    status: 200,
    headers: {
      'Content-Type': result.mimeType,
      'Content-Disposition': `attachment; filename="${result.filename}"`,
    },
  });
}
