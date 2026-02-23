/**
 * ═══════════════════════════════════════════════════════════════════════════
 * REPORT TEMPLATE LIBRARY — Top-Level Barrel Export
 * ═══════════════════════════════════════════════════════════════════════════
 */

// Catalog
export {
  ALL_REPORT_TEMPLATES,
  getReportTemplate,
  getReportTemplateById,
  getReportTemplateBySlug,
  getReportTemplateByCatalogNumber,
  getReportsByDepartment,
  getReportsByCategory,
  getReportsByTeam,
  filterReportTemplates,
  searchReportTemplates,
  getReportDepartments,
  getReportCategories,
  getReportTeams,
  getReportCatalogStats,
} from './catalog';
export type { ReportFilterOptions } from './catalog';
export * from './catalog/report-registry';

// Cascade
export * from './cascade';

// Services
export * from './services';

// Renderer
export * from './renderer';

// Schema Action Binding
export { generateReportAction, getReportTemplatesForEntity, getEntityTypesWithReportTemplates } from './schema-action-binding';
