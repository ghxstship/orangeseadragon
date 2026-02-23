/**
 * ═══════════════════════════════════════════════════════════════════════════
 * SCHEMA-DERIVED FIELD OPTIONS — SSOT UTILITY
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Extracts field options, status configs, and enum values directly from
 * EntitySchema definitions. This is the SINGLE SOURCE OF TRUTH for all
 * status/enum display logic.
 *
 * NEVER hardcode status values, colors, or labels in pages or components.
 * ALWAYS derive them from schema via these utilities.
 */

import type { EntitySchema } from './types';

// ─────────────────────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface ResolvedFieldOption {
  value: string;
  label: string;
  color?: string;
  icon?: string;
  disabled?: boolean;
}

export interface StatusDisplayConfig {
  label: string;
  color: string;
  icon?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// CORE: Extract field options from schema
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get resolved options for any select/multiselect/radio field from a schema.
 * Returns empty array if field has no static options or is not a selection type.
 */
export function getFieldOptions(
  schema: EntitySchema,
  fieldName: string
): ResolvedFieldOption[] {
  const field = schema.data.fields[fieldName];
  if (!field) return [];

  const { options } = field;
  if (!options) return [];

  // Static array of FieldOption objects
  if (Array.isArray(options)) {
    return options.map((opt) =>
      typeof opt === 'string'
        ? { value: opt, label: formatLabel(opt) }
        : { value: opt.value, label: opt.label, color: opt.color, icon: opt.icon, disabled: opt.disabled }
    );
  }

  // Dynamic function — cannot resolve statically, return empty
  return [];
}

/**
 * Get status options specifically — shorthand for getFieldOptions(schema, 'status').
 */
export function getStatusOptions(schema: EntitySchema): ResolvedFieldOption[] {
  return getFieldOptions(schema, 'status');
}

/**
 * Get a map of status value → display config (label, color, icon).
 * Use this in UI components instead of inline statusConfig objects.
 */
export function getStatusDisplayMap(
  schema: EntitySchema,
  fieldName = 'status'
): Record<string, StatusDisplayConfig> {
  const options = getFieldOptions(schema, fieldName);
  const map: Record<string, StatusDisplayConfig> = {};

  for (const opt of options) {
    map[opt.value] = {
      label: opt.label,
      color: opt.color ?? 'gray',
      icon: opt.icon,
    };
  }

  return map;
}

/**
 * Get status values as a const-like array of strings.
 * Use this to replace hardcoded enum arrays.
 */
export function getStatusValues(
  schema: EntitySchema,
  fieldName = 'status'
): string[] {
  return getFieldOptions(schema, fieldName).map((o) => o.value);
}

/**
 * Get a const-like object mapping UPPER_CASE keys to values.
 * Use this to replace enums.ts status consts (e.g., PROJECT_STATUS).
 *
 * Example: getStatusEnum(projectSchema) →
 *   { PLANNING: 'planning', ACTIVE: 'active', ON_HOLD: 'on-hold', ... }
 */
export function getStatusEnum(
  schema: EntitySchema,
  fieldName = 'status'
): Record<string, string> {
  const options = getFieldOptions(schema, fieldName);
  const result: Record<string, string> = {};

  for (const opt of options) {
    const key = opt.value.toUpperCase().replace(/[- ]/g, '_');
    result[key] = opt.value;
  }

  return result;
}

/**
 * Get options for any field across all schemas in a registry.
 * Useful for cross-entity status aggregation (e.g., dashboard filters).
 */
export function getFieldOptionsFromRegistry(
  registry: Record<string, EntitySchema>,
  fieldName: string
): Record<string, ResolvedFieldOption[]> {
  const result: Record<string, ResolvedFieldOption[]> = {};

  for (const [key, schema] of Object.entries(registry)) {
    const options = getFieldOptions(schema, fieldName);
    if (options.length > 0) {
      result[key] = options;
    }
  }

  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// KANBAN: Extract column definitions from schema
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get kanban column definitions derived from the schema's kanban view config.
 * Falls back to status field options if no explicit kanban columns defined.
 */
export function getKanbanColumns(
  schema: EntitySchema
): ResolvedFieldOption[] {
  const kanban = schema.views.kanban;
  if (kanban?.columns) {
    return kanban.columns.map((col) => ({
      value: col.value,
      label: col.label,
      color: col.color,
      icon: col.icon,
    }));
  }

  // Fallback: derive from the kanban columnField's options
  if (kanban?.columnField) {
    return getFieldOptions(schema, kanban.columnField);
  }

  // Last resort: derive from status field
  return getStatusOptions(schema);
}

// ─────────────────────────────────────────────────────────────────────────────
// FILTER: Extract quick filter values from schema
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Get quick filter definitions from schema.
 * These are the SSOT for tab/filter bar options.
 */
export function getQuickFilters(schema: EntitySchema) {
  return schema.filters.quick;
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function formatLabel(value: string): string {
  return value
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
