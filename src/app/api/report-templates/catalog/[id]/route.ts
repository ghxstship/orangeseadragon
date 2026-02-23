import { NextRequest, NextResponse } from 'next/server';
import {
  getReportTemplateById,
  getReportTemplateBySlug,
  getReportTemplateByCatalogNumber,
} from '@/lib/report-templates/catalog';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  // Try numeric catalog number first
  const num = Number(id);
  if (!isNaN(num)) {
    const template = getReportTemplateByCatalogNumber(num);
    if (template) return NextResponse.json(template);
  }

  // Try by id, then slug
  const template = getReportTemplateById(id) ?? getReportTemplateBySlug(id);

  if (!template) {
    return NextResponse.json({ error: 'Report template not found' }, { status: 404 });
  }

  return NextResponse.json(template);
}
