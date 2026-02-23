import { NextRequest, NextResponse } from 'next/server';
import {
  ALL_REPORT_TEMPLATES,
  filterReportTemplates,
  searchReportTemplates,
  getReportCatalogStats,
} from '@/lib/report-templates/catalog';
import type { ReportDepartment, ReportCategory } from '@/lib/report-templates/catalog/report-registry';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const query = searchParams.get('q');
  const department = searchParams.get('department') as ReportDepartment | null;
  const category = searchParams.get('category') as ReportCategory | null;
  const team = searchParams.get('team');
  const readiness = searchParams.get('readiness') as 'ready' | 'needs_customization' | 'framework_only' | null;
  const industry = searchParams.get('industry');
  const tags = searchParams.get('tags')?.split(',').filter(Boolean);
  const includeMeta = searchParams.get('meta') === 'true';

  let results = ALL_REPORT_TEMPLATES;

  // Text search takes priority
  if (query) {
    results = searchReportTemplates(query);
  }

  // Apply structured filters
  if (department || category || team || readiness || industry || tags) {
    const filtered = filterReportTemplates({
      department: department ?? undefined,
      category: category ?? undefined,
      team: team ?? undefined,
      readinessStatus: readiness ?? undefined,
      industryRelevance: industry ?? undefined,
      tags,
    });

    // Intersect with search results if both are present
    if (query) {
      const filteredIds = new Set(filtered.map((t) => t.id));
      results = results.filter((t) => filteredIds.has(t.id));
    } else {
      results = filtered;
    }
  }

  const response: Record<string, unknown> = {
    templates: results,
    count: results.length,
  };

  if (includeMeta) {
    response.stats = getReportCatalogStats();
  }

  return NextResponse.json(response);
}
