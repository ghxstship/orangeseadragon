/**
 * Document Template Schema Action Binding
 *
 * Provides a "Generate Document" row action that can be injected into any
 * EntitySchema's actions.row array. The action navigates to the template
 * catalog pre-filtered by the entity type.
 *
 * Usage in a schema file:
 *   import { generateDocumentAction } from '@/lib/document-templates/schema-action-binding';
 *   actions: {
 *     row: [
 *       ...existingActions,
 *       generateDocumentAction('contract'),
 *     ],
 *   }
 */

import { getTemplatesForEntity, ALL_DOCUMENT_TEMPLATES } from './catalog';

export function generateDocumentAction(entityType: string) {
  return {
    key: 'generate_document',
    label: 'Generate Document',
    icon: 'FileDown',
    handler: {
      type: 'navigate' as const,
      path: (r: Record<string, unknown>) =>
        `/core/documents/templates/catalog?entity=${entityType}&entityId=${r.id}`,
    },
    condition: () => {
      const templates = getTemplatesForEntity(entityType);
      return templates.length > 0;
    },
  };
}

/**
 * Returns the list of entity types that have at least one template binding.
 * Useful for bulk-wiring or auditing.
 */
export function getEntityTypesWithTemplates(): string[] {
  const entityTypes = new Set<string>();
  for (const t of ALL_DOCUMENT_TEMPLATES) {
    for (const binding of t.entityBindings) {
      entityTypes.add(binding);
    }
  }
  return Array.from(entityTypes).sort();
}
