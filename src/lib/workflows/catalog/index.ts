/**
 * Workflow Plugin Catalog — Barrel Index
 *
 * Aggregates all 140 plugins from 12 departments and provides
 * lookup, filter, and search utilities.
 */

export * from './plugin-registry';

import type {
  WorkflowPlugin,
  PluginDepartment,
  AiAutomationType,
  TurnkeyStatus,
} from './plugin-registry';

import { businessPlugins } from './plugins/business';
import { financePlugins } from './plugins/finance';
import { peoplePlugins } from './plugins/people';
import { productionsPlugins } from './plugins/productions';
import { operationsPlugins } from './plugins/operations';
import { assetsPlugins } from './plugins/assets';
import { analyticsPlugins } from './plugins/analytics';
import { corePlugins } from './plugins/core';
import { networkPlugins } from './plugins/network';
import { procurementPlugins } from './plugins/procurement';
import { compliancePlugins } from './plugins/compliance';
import { supportPlugins } from './plugins/support';

// ── Full Catalog ─────────────────────────────────────────────────────────

export const ALL_PLUGINS: WorkflowPlugin[] = [
  ...businessPlugins,
  ...financePlugins,
  ...peoplePlugins,
  ...productionsPlugins,
  ...operationsPlugins,
  ...assetsPlugins,
  ...analyticsPlugins,
  ...corePlugins,
  ...networkPlugins,
  ...procurementPlugins,
  ...compliancePlugins,
  ...supportPlugins,
];

// ── Lookup Maps ──────────────────────────────────────────────────────────

const _pluginById = new Map<string, WorkflowPlugin>();
for (const p of ALL_PLUGINS) {
  _pluginById.set(p.id, p);
}

const _pluginsByCatalogNumber = new Map<number, WorkflowPlugin>();
for (const p of ALL_PLUGINS) {
  _pluginsByCatalogNumber.set(p.catalogNumber, p);
}

// ── Lookup Functions ─────────────────────────────────────────────────────

export function getPluginById(id: string): WorkflowPlugin | undefined {
  return _pluginById.get(id);
}

export function getPluginByCatalogNumber(num: number): WorkflowPlugin | undefined {
  return _pluginsByCatalogNumber.get(num);
}

// ── Filter Functions ─────────────────────────────────────────────────────

export interface PluginFilterOptions {
  department?: PluginDepartment;
  aiAutomationType?: AiAutomationType;
  turnkeyStatus?: TurnkeyStatus;
  search?: string;
  tags?: string[];
  triggerType?: WorkflowPlugin['triggerType'];
}

export function filterPlugins(options: PluginFilterOptions): WorkflowPlugin[] {
  let results = ALL_PLUGINS;

  if (options.department) {
    results = results.filter((p) => p.department === options.department);
  }

  if (options.aiAutomationType) {
    results = results.filter((p) => p.aiAutomationType === options.aiAutomationType);
  }

  if (options.turnkeyStatus) {
    results = results.filter((p) => p.turnkeyStatus === options.turnkeyStatus);
  }

  if (options.triggerType) {
    results = results.filter((p) => p.triggerType === options.triggerType);
  }

  if (options.tags && options.tags.length > 0) {
    const tagSet = new Set(options.tags.map((t) => t.toLowerCase()));
    results = results.filter((p) => p.tags.some((t) => tagSet.has(t.toLowerCase())));
  }

  if (options.search) {
    const q = options.search.toLowerCase();
    results = results.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        p.team.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }

  return results;
}

// ── Aggregation Functions ────────────────────────────────────────────────

export function getPluginsByDepartment(): Record<PluginDepartment, WorkflowPlugin[]> {
  const result = {} as Record<PluginDepartment, WorkflowPlugin[]>;
  for (const p of ALL_PLUGINS) {
    if (!result[p.department]) {
      result[p.department] = [];
    }
    result[p.department].push(p);
  }
  return result;
}

export function getPluginCountByDepartment(): Record<PluginDepartment, number> {
  const result = {} as Record<PluginDepartment, number>;
  for (const p of ALL_PLUGINS) {
    result[p.department] = (result[p.department] || 0) + 1;
  }
  return result;
}

export function getPluginCountByTurnkeyStatus(): Record<TurnkeyStatus, number> {
  const result = {} as Record<TurnkeyStatus, number>;
  for (const p of ALL_PLUGINS) {
    result[p.turnkeyStatus] = (result[p.turnkeyStatus] || 0) + 1;
  }
  return result;
}

export function getPluginCountByAiType(): Record<AiAutomationType, number> {
  const result = {} as Record<AiAutomationType, number>;
  for (const p of ALL_PLUGINS) {
    result[p.aiAutomationType] = (result[p.aiAutomationType] || 0) + 1;
  }
  return result;
}

// ── Department-specific exports ──────────────────────────────────────────

export {
  businessPlugins,
  financePlugins,
  peoplePlugins,
  productionsPlugins,
  operationsPlugins,
  assetsPlugins,
  analyticsPlugins,
  corePlugins,
  networkPlugins,
  procurementPlugins,
  compliancePlugins,
  supportPlugins,
};
