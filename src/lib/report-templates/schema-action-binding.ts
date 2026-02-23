/**
 * Report Template Schema Action Binding
 *
 * Provides a "Generate Report" row action that can be injected into any
 * EntitySchema's actions.row array. The action navigates to the template
 * catalog pre-filtered by the entity type.
 *
 * Usage in a schema file:
 *   import { generateReportAction } from '@/lib/report-templates/schema-action-binding';
 *   actions: {
 *     row: [
 *       ...existingActions,
 *       generateReportAction('invoice'),
 *     ],
 *   }
 */

import { ALL_REPORT_TEMPLATES } from './catalog';

/**
 * Returns report templates that bind to a given entity type.
 */
export function getReportTemplatesForEntity(entityType: string) {
  return ALL_REPORT_TEMPLATES.filter(
    (t) => t.entityBindings?.includes(entityType),
  );
}

/**
 * Creates a "Generate Report" row action for use in entity schema definitions.
 */
export function generateReportAction(entityType: string) {
  return {
    key: 'generate_report',
    label: 'Generate Report',
    icon: 'BarChart3',
    handler: {
      type: 'navigate' as const,
      path: (r: Record<string, unknown>) =>
        `/analytics/reports/templates/catalog?entity=${entityType}&entityId=${r.id}`,
    },
    condition: () => {
      const templates = getReportTemplatesForEntity(entityType);
      return templates.length > 0;
    },
  };
}

/**
 * Returns the list of entity types that have at least one report template binding.
 */
export function getEntityTypesWithReportTemplates(): string[] {
  const entityTypes = new Set<string>();
  for (const t of ALL_REPORT_TEMPLATES) {
    if (t.entityBindings) {
      for (const binding of t.entityBindings) {
        entityTypes.add(binding);
      }
    }
  }
  return Array.from(entityTypes).sort();
}
