/**
 * Document Template Catalog — Barrel Index
 *
 * Aggregates all 134 templates from 12 departments and provides
 * lookup, filter, and search utilities.
 *
 * Architecturally parallel to src/lib/workflows/catalog/index.ts
 */

export * from './template-registry';

import type {
  DocumentTemplateDefinition,
  TemplateDepartment,
  TemplateCategory,
  ReadinessStatus,
  OutputFormat,
} from './template-registry';

import { productionsTemplates } from './templates/productions';
import { financeTemplates } from './templates/finance';
import { peopleTemplates } from './templates/people';
import { businessTemplates } from './templates/business';
import { operationsTemplates } from './templates/operations';
import { assetsTemplates } from './templates/assets';
import { complianceTemplates } from './templates/compliance';
import { coreTemplates } from './templates/core';
import { networkTemplates } from './templates/network';
import { procurementTemplates } from './templates/procurement';
import { analyticsTemplates } from './templates/analytics';
import { supportTemplates } from './templates/support';

// ── Full Catalog ─────────────────────────────────────────────────────────

export const ALL_DOCUMENT_TEMPLATES: DocumentTemplateDefinition[] = [
  ...productionsTemplates,
  ...financeTemplates,
  ...peopleTemplates,
  ...businessTemplates,
  ...operationsTemplates,
  ...assetsTemplates,
  ...complianceTemplates,
  ...coreTemplates,
  ...networkTemplates,
  ...procurementTemplates,
  ...analyticsTemplates,
  ...supportTemplates,
];

// ── Lookup Maps ──────────────────────────────────────────────────────────

const _templateById = new Map<string, DocumentTemplateDefinition>();
for (const t of ALL_DOCUMENT_TEMPLATES) {
  _templateById.set(t.id, t);
}

const _templateByCatalogNumber = new Map<number, DocumentTemplateDefinition>();
for (const t of ALL_DOCUMENT_TEMPLATES) {
  _templateByCatalogNumber.set(t.catalogNumber, t);
}

const _templateBySlug = new Map<string, DocumentTemplateDefinition>();
for (const t of ALL_DOCUMENT_TEMPLATES) {
  _templateBySlug.set(t.slug, t);
}

// ── Lookup Functions ─────────────────────────────────────────────────────

export function getTemplateById(id: string): DocumentTemplateDefinition | undefined {
  return _templateById.get(id);
}

export function getTemplateByCatalogNumber(num: number): DocumentTemplateDefinition | undefined {
  return _templateByCatalogNumber.get(num);
}

export function getTemplateBySlug(slug: string): DocumentTemplateDefinition | undefined {
  return _templateBySlug.get(slug);
}

// ── Filter Functions ─────────────────────────────────────────────────────

export interface TemplateFilterOptions {
  department?: TemplateDepartment;
  category?: TemplateCategory;
  readinessStatus?: ReadinessStatus;
  outputFormat?: OutputFormat;
  entityBinding?: string;
  search?: string;
  tags?: string[];
  industryRelevance?: string;
}

export function filterTemplates(options: TemplateFilterOptions): DocumentTemplateDefinition[] {
  let results = ALL_DOCUMENT_TEMPLATES;

  if (options.department) {
    results = results.filter((t) => t.department === options.department);
  }

  if (options.category) {
    results = results.filter((t) => t.category === options.category);
  }

  if (options.readinessStatus) {
    results = results.filter((t) => t.readinessStatus === options.readinessStatus);
  }

  if (options.outputFormat) {
    results = results.filter((t) => t.outputFormats.includes(options.outputFormat!));
  }

  if (options.entityBinding) {
    results = results.filter((t) => t.entityBindings.includes(options.entityBinding!));
  }

  if (options.industryRelevance) {
    results = results.filter(
      (t) => t.industryRelevance.includes('all') || t.industryRelevance.includes(options.industryRelevance!),
    );
  }

  if (options.tags && options.tags.length > 0) {
    const tagSet = new Set(options.tags.map((t) => t.toLowerCase()));
    results = results.filter((t) => t.tags.some((tag) => tagSet.has(tag.toLowerCase())));
  }

  if (options.search) {
    const q = options.search.toLowerCase();
    results = results.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        t.team.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q),
    );
  }

  return results;
}

// ── Aggregation Functions ────────────────────────────────────────────────

export function getTemplatesByDepartment(): Record<TemplateDepartment, DocumentTemplateDefinition[]> {
  const result = {} as Record<TemplateDepartment, DocumentTemplateDefinition[]>;
  for (const t of ALL_DOCUMENT_TEMPLATES) {
    if (!result[t.department]) {
      result[t.department] = [];
    }
    result[t.department].push(t);
  }
  return result;
}

export function getTemplateCountByDepartment(): Record<TemplateDepartment, number> {
  const result = {} as Record<TemplateDepartment, number>;
  for (const t of ALL_DOCUMENT_TEMPLATES) {
    result[t.department] = (result[t.department] || 0) + 1;
  }
  return result;
}

export function getTemplateCountByCategory(): Record<TemplateCategory, number> {
  const result = {} as Record<TemplateCategory, number>;
  for (const t of ALL_DOCUMENT_TEMPLATES) {
    result[t.category] = (result[t.category] || 0) + 1;
  }
  return result;
}

export function getTemplateCountByReadiness(): Record<ReadinessStatus, number> {
  const result = {} as Record<ReadinessStatus, number>;
  for (const t of ALL_DOCUMENT_TEMPLATES) {
    result[t.readinessStatus] = (result[t.readinessStatus] || 0) + 1;
  }
  return result;
}

export function getTemplatesForEntity(entityType: string): DocumentTemplateDefinition[] {
  return ALL_DOCUMENT_TEMPLATES.filter((t) => t.entityBindings.includes(entityType));
}

// ── Department-specific exports ──────────────────────────────────────────

export {
  productionsTemplates,
  financeTemplates,
  peopleTemplates,
  businessTemplates,
  operationsTemplates,
  assetsTemplates,
  complianceTemplates,
  coreTemplates,
  networkTemplates,
  procurementTemplates,
  analyticsTemplates,
  supportTemplates,
};
