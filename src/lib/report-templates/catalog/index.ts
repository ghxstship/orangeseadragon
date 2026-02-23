/**
 * ═══════════════════════════════════════════════════════════════════════════
 * REPORT TEMPLATE CATALOG — Aggregation & Lookup
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Aggregates all department report templates into a single registry.
 * Provides lookup maps and filter/search utilities.
 */

import type { ReportTemplateDefinition, ReportDepartment, ReportCategory } from './report-registry';

import { productionsReports } from './templates/productions';
import { financeReports } from './templates/finance';
import { peopleReports } from './templates/people';
import { businessReports } from './templates/business';
import { operationsReports } from './templates/operations';
import { assetsReports } from './templates/assets';
import { complianceReports } from './templates/compliance';
import { coreReports } from './templates/core';
import { networkReports } from './templates/network';
import { procurementReports } from './templates/procurement';
import { analyticsReports } from './templates/analytics';
import { supportReports } from './templates/support';

// ─── Aggregated Registry ─────────────────────────────────────────────────────

export const ALL_REPORT_TEMPLATES: ReportTemplateDefinition[] = [
  ...productionsReports,
  ...financeReports,
  ...peopleReports,
  ...businessReports,
  ...operationsReports,
  ...assetsReports,
  ...complianceReports,
  ...coreReports,
  ...networkReports,
  ...procurementReports,
  ...analyticsReports,
  ...supportReports,
];

// ─── Lookup Maps ─────────────────────────────────────────────────────────────

const byId = new Map<string, ReportTemplateDefinition>();
const bySlug = new Map<string, ReportTemplateDefinition>();
const byCatalogNumber = new Map<number, ReportTemplateDefinition>();

for (const t of ALL_REPORT_TEMPLATES) {
  byId.set(t.id, t);
  bySlug.set(t.slug, t);
  byCatalogNumber.set(t.catalogNumber, t);
}

// ─── Lookup Functions ────────────────────────────────────────────────────────

export function getReportTemplateById(id: string): ReportTemplateDefinition | undefined {
  return byId.get(id);
}

export function getReportTemplateBySlug(slug: string): ReportTemplateDefinition | undefined {
  return bySlug.get(slug);
}

export function getReportTemplateByCatalogNumber(num: number): ReportTemplateDefinition | undefined {
  return byCatalogNumber.get(num);
}

/**
 * Backward-compatible lookup: resolves by id first, then slug.
 */
export function getReportTemplate(idOrSlug: string): ReportTemplateDefinition | undefined {
  return byId.get(idOrSlug) ?? bySlug.get(idOrSlug);
}

// ─── Filter Functions ────────────────────────────────────────────────────────

export function getReportsByDepartment(department: ReportDepartment): ReportTemplateDefinition[] {
  return ALL_REPORT_TEMPLATES.filter((t) => t.department === department);
}

export function getReportsByCategory(category: ReportCategory | 'all'): ReportTemplateDefinition[] {
  if (category === 'all') return ALL_REPORT_TEMPLATES;
  return ALL_REPORT_TEMPLATES.filter((t) => t.category === category);
}

export function getReportsByTeam(department: ReportDepartment, team: string): ReportTemplateDefinition[] {
  return ALL_REPORT_TEMPLATES.filter((t) => t.department === department && t.team === team);
}

export interface ReportFilterOptions {
  department?: ReportDepartment;
  category?: ReportCategory;
  team?: string;
  readinessStatus?: ReportTemplateDefinition['readinessStatus'];
  industryRelevance?: string;
  tags?: string[];
}

export function filterReportTemplates(options: ReportFilterOptions): ReportTemplateDefinition[] {
  return ALL_REPORT_TEMPLATES.filter((t) => {
    if (options.department && t.department !== options.department) return false;
    if (options.category && t.category !== options.category) return false;
    if (options.team && t.team !== options.team) return false;
    if (options.readinessStatus && t.readinessStatus !== options.readinessStatus) return false;
    if (options.industryRelevance && !t.industryRelevance.includes(options.industryRelevance) && !t.industryRelevance.includes('all')) return false;
    if (options.tags && options.tags.length > 0) {
      const hasTag = options.tags.some((tag) => t.tags.includes(tag));
      if (!hasTag) return false;
    }
    return true;
  });
}

// ─── Search ──────────────────────────────────────────────────────────────────

export function searchReportTemplates(query: string): ReportTemplateDefinition[] {
  if (!query.trim()) return ALL_REPORT_TEMPLATES;
  const q = query.toLowerCase();
  return ALL_REPORT_TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.tags.some((tag) => tag.includes(q)) ||
      t.department.includes(q) ||
      t.team.toLowerCase().includes(q) ||
      t.category.includes(q),
  );
}

// ─── Metadata ────────────────────────────────────────────────────────────────

export function getReportDepartments(): ReportDepartment[] {
  const deps = new Set<ReportDepartment>();
  for (const t of ALL_REPORT_TEMPLATES) deps.add(t.department);
  return Array.from(deps).sort();
}

export function getReportCategories(): ReportCategory[] {
  const cats = new Set<ReportCategory>();
  for (const t of ALL_REPORT_TEMPLATES) cats.add(t.category);
  return Array.from(cats).sort();
}

export function getReportTeams(department: ReportDepartment): string[] {
  const teams = new Set<string>();
  for (const t of ALL_REPORT_TEMPLATES) {
    if (t.department === department) teams.add(t.team);
  }
  return Array.from(teams).sort();
}

export function getReportCatalogStats() {
  const byDept: Record<string, number> = {};
  const byCat: Record<string, number> = {};
  for (const t of ALL_REPORT_TEMPLATES) {
    byDept[t.department] = (byDept[t.department] ?? 0) + 1;
    byCat[t.category] = (byCat[t.category] ?? 0) + 1;
  }
  return {
    total: ALL_REPORT_TEMPLATES.length,
    byDepartment: byDept,
    byCategory: byCat,
  };
}

// ─── Re-exports ──────────────────────────────────────────────────────────────

export type { ReportTemplateDefinition } from './report-registry';
export * from './report-registry';
