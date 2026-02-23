/**
 * ═══════════════════════════════════════════════════════════════════════════
 * REPORT TEMPLATE CASCADE — Resolver
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Resolves the effective report template configuration by merging overrides
 * from multiple cascade scopes (system → org → dept → team → individual).
 * Higher-priority scopes can lock fields to prevent lower-scope overrides.
 */

import type {
  ReportCascadeScope,
  ReportTemplateInstance,
  ReportTemplateOverride,
  ResolvedReportTemplate,
  FieldLock,
  LockableField,
} from './types';
import { SCOPE_PRIORITY } from './types';
import type { ReportTemplateDefinition } from '../catalog/report-registry';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sortByPriority(instances: ReportTemplateInstance[]): ReportTemplateInstance[] {
  return [...instances].sort(
    (a, b) => (SCOPE_PRIORITY[b.scope] ?? 99) - (SCOPE_PRIORITY[a.scope] ?? 99),
  );
}

function isFieldLocked(field: LockableField, locks: FieldLock[], currentScope: ReportCascadeScope): boolean {
  return locks.some(
    (lock) =>
      lock.field === field &&
      SCOPE_PRIORITY[lock.lockedBy] > SCOPE_PRIORITY[currentScope],
  );
}

// ─── Resolver ────────────────────────────────────────────────────────────────

export interface ResolveCascadeOptions {
  /** The system-level template definition */
  template: ReportTemplateDefinition;
  /** All instances for this template, across all scopes */
  instances: ReportTemplateInstance[];
  /** The user's current scope context */
  userContext: {
    userId: string;
    teamId?: string;
    departmentId?: string;
    organizationId: string;
  };
}

/**
 * Resolves the effective report template by applying cascade overrides.
 *
 * Resolution order (lowest to highest priority):
 * 1. system (base template definition — read-only)
 * 2. organization
 * 3. department
 * 4. team
 * 5. individual
 *
 * Higher-priority scopes can lock fields, preventing lower-priority
 * scopes from overriding them.
 */
export function resolveReportCascade(options: ResolveCascadeOptions): ResolvedReportTemplate {
  const { template, instances, userContext } = options;

  // Filter instances relevant to this user's context
  const relevantInstances = instances.filter((inst) => {
    if (inst.templateId !== template.id) return false;
    if (inst.organizationId !== userContext.organizationId) return false;

    switch (inst.scope) {
      case 'organization':
        return true;
      case 'department':
        return inst.scopeTargetId === userContext.departmentId;
      case 'team':
        return inst.scopeTargetId === userContext.teamId;
      case 'individual':
        return inst.scopeTargetId === userContext.userId;
      default:
        return false;
    }
  });

  // Sort from lowest priority (organization) to highest (individual)
  const sorted = sortByPriority(relevantInstances);

  // Build effective overrides
  const effective: ReportTemplateOverride = {};
  const fieldSources: Partial<Record<LockableField, ReportCascadeScope>> = {};
  const allLocks: FieldLock[] = [];

  // Collect all locks first (higher scopes can lock fields)
  for (const inst of sorted) {
    for (const lock of inst.lockedFields) {
      if (!allLocks.some((l) => l.field === lock.field)) {
        allLocks.push(lock);
      }
    }
  }

  // Apply overrides from lowest to highest priority
  // Reverse so we go org → dept → team → individual
  const applyOrder = [...sorted].reverse();

  for (const inst of applyOrder) {
    const overrideKeys = Object.keys(inst.overrides) as LockableField[];

    for (const key of overrideKeys) {
      const value = inst.overrides[key];
      if (value === undefined || value === null) continue;

      // Skip if this field is locked by a higher-priority scope
      if (isFieldLocked(key, allLocks, inst.scope)) continue;

      // Apply the override
      (effective as Record<string, unknown>)[key] = value;
      fieldSources[key] = inst.scope;
    }
  }

  return {
    templateId: template.id,
    effective,
    fieldSources,
    lockedFields: allLocks,
    contributingInstances: relevantInstances,
  };
}

/**
 * Merges the resolved cascade overrides with the base template definition
 * to produce a fully resolved template ready for execution.
 */
export function mergeWithBaseTemplate(
  template: ReportTemplateDefinition,
  resolved: ResolvedReportTemplate,
): ReportTemplateDefinition {
  const { effective } = resolved;

  return {
    ...template,
    name: effective.displayName ?? template.name,
    description: effective.displayDescription ?? template.description,
    chartType: effective.chartType ?? template.chartType,
    metrics: effective.metrics ?? template.metrics,
    dimensions: effective.dimensions ?? template.dimensions,
    filters: effective.filters ?? template.filters,
    targets: effective.targets ?? template.targets,
    defaultPeriod: effective.defaultPeriod ?? template.defaultPeriod,
    outputFormats: effective.outputFormats ?? template.outputFormats,
  };
}

/**
 * Checks if a user can override a specific field at their scope level.
 */
export function canOverrideField(
  field: LockableField,
  userScope: ReportCascadeScope,
  locks: FieldLock[],
): boolean {
  return !isFieldLocked(field, locks, userScope);
}

/**
 * Returns all fields that are locked for a given scope.
 */
export function getLockedFieldsForScope(
  scope: ReportCascadeScope,
  locks: FieldLock[],
): LockableField[] {
  return locks
    .filter((lock) => SCOPE_PRIORITY[lock.lockedBy] > SCOPE_PRIORITY[scope])
    .map((lock) => lock.field);
}
