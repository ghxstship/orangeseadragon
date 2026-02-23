/**
 * AI-First Natural Language Configuration
 *
 * Provides intelligent plugin matching from natural language descriptions.
 * Used by the catalog search bar and command palette to suggest workflows
 * from conversational input.
 */

import { ALL_PLUGINS, filterPlugins } from './index';
import type { WorkflowPlugin } from './plugin-registry';

// ── Intent Keywords ──────────────────────────────────────────────────────

const INTENT_KEYWORDS: Record<string, string[]> = {
  // Trigger-related
  remind: ['reminder', 'remind', 'alert', 'notify', 'notification', 'follow-up', 'followup'],
  approve: ['approve', 'approval', 'sign-off', 'authorize', 'validate'],
  schedule: ['schedule', 'recurring', 'cron', 'periodic', 'weekly', 'daily', 'monthly'],
  automate: ['automate', 'automation', 'auto', 'trigger', 'workflow'],
  track: ['track', 'monitor', 'watch', 'observe', 'detect'],
  generate: ['generate', 'create', 'build', 'produce', 'draft'],
  assign: ['assign', 'route', 'distribute', 'allocate', 'match'],
  escalate: ['escalate', 'overdue', 'late', 'missed', 'expired'],
  analyze: ['analyze', 'analysis', 'report', 'insight', 'forecast', 'predict'],
  onboard: ['onboard', 'onboarding', 'welcome', 'new hire', 'new employee'],

  // Entity-related
  invoice: ['invoice', 'billing', 'payment', 'ar', 'receivable'],
  expense: ['expense', 'receipt', 'reimbursement', 'ap', 'payable'],
  lead: ['lead', 'prospect', 'opportunity', 'pipeline', 'crm'],
  task: ['task', 'todo', 'assignment', 'deadline', 'due'],
  event: ['event', 'show', 'production', 'concert', 'festival'],
  crew: ['crew', 'staff', 'team', 'employee', 'worker', 'shift'],
  asset: ['asset', 'equipment', 'inventory', 'gear', 'tool'],
  vendor: ['vendor', 'supplier', 'contractor', 'procurement'],
  ticket: ['ticket', 'support', 'help', 'issue', 'request'],
  document: ['document', 'contract', 'policy', 'certificate', 'license'],
  budget: ['budget', 'spend', 'cost', 'financial', 'cash'],
};

// ── Scoring ──────────────────────────────────────────────────────────────

interface ScoredPlugin {
  plugin: WorkflowPlugin;
  score: number;
  matchedTerms: string[];
}

function scorePlugin(plugin: WorkflowPlugin, query: string): ScoredPlugin {
  const q = query.toLowerCase();
  const tokens = q.split(/\s+/).filter((t) => t.length > 2);
  let score = 0;
  const matchedTerms: string[] = [];

  // Direct name match (highest weight)
  if (plugin.name.toLowerCase().includes(q)) {
    score += 100;
    matchedTerms.push('name');
  }

  // Token-level matching against plugin fields
  for (const token of tokens) {
    if (plugin.name.toLowerCase().includes(token)) {
      score += 15;
      matchedTerms.push(token);
    }
    if (plugin.description.toLowerCase().includes(token)) {
      score += 8;
      matchedTerms.push(token);
    }
    if (plugin.tags.some((t) => t.toLowerCase().includes(token))) {
      score += 10;
      matchedTerms.push(token);
    }
    if (plugin.team.toLowerCase().includes(token)) {
      score += 5;
      matchedTerms.push(token);
    }
    if (plugin.category.toLowerCase().includes(token)) {
      score += 5;
    }
  }

  // Intent keyword matching
  for (const [_intent, keywords] of Object.entries(INTENT_KEYWORDS)) {
    const intentMatch = keywords.some((kw) => q.includes(kw));
    if (intentMatch) {
      const pluginText = `${plugin.name} ${plugin.description} ${plugin.tags.join(' ')}`.toLowerCase();
      if (keywords.some((kw) => pluginText.includes(kw))) {
        score += 12;
      }
    }
  }

  // Boost ready plugins
  if (plugin.turnkeyStatus === 'ready') score += 3;

  return { plugin, score, matchedTerms: [...new Set(matchedTerms)] };
}

// ── Public API ───────────────────────────────────────────────────────────

export interface NlSearchResult {
  plugins: WorkflowPlugin[];
  totalMatches: number;
  suggestedAction?: string;
}

/**
 * Search plugins using natural language.
 *
 * Examples:
 *   "remind me about overdue invoices"
 *   "automate crew scheduling"
 *   "when a deal closes, generate a report"
 *   "track equipment maintenance"
 */
export function nlSearchPlugins(query: string, limit = 10): NlSearchResult {
  if (!query.trim()) {
    return { plugins: [], totalMatches: 0 };
  }

  const scored = ALL_PLUGINS
    .map((p) => scorePlugin(p, query))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  const topPlugins = scored.slice(0, limit).map((s) => s.plugin);

  // Generate a suggested action based on the top match
  let suggestedAction: string | undefined;
  const topScored = scored[0];
  if (topScored && topScored.score > 30) {
    suggestedAction = `Install "${topScored.plugin.name}" to ${topScored.plugin.description.toLowerCase().slice(0, 80)}`;
  }

  return {
    plugins: topPlugins,
    totalMatches: scored.length,
    suggestedAction,
  };
}

/**
 * Get plugin recommendations based on an entity context.
 *
 * E.g., when viewing an invoice, suggest invoice-related plugins.
 */
export function getContextualRecommendations(
  entityType: string,
  limit = 5,
): WorkflowPlugin[] {
  // Map entity types to likely tags
  const tagMap: Record<string, string[]> = {
    invoice: ['invoices', 'billing', 'overdue', 'collections'],
    expense: ['expenses', 'approval', 'receipts'],
    deal: ['deals', 'pipeline', 'leads', 'sales'],
    task: ['tasks', 'reminders', 'overdue', 'assignment'],
    event: ['events', 'show-call', 'runsheet', 'crew'],
    project: ['milestones', 'tasks', 'budgets'],
    contact: ['leads', 'crm', 'follow-up'],
    asset: ['checkout', 'maintenance', 'inventory'],
    employee: ['onboarding', 'certifications', 'timesheets'],
    ticket: ['tickets', 'sla', 'classification'],
    vendor: ['vendor', 'contracts', 'insurance'],
  };

  const tags = tagMap[entityType.toLowerCase()] || [entityType.toLowerCase()];

  return filterPlugins({ tags }).slice(0, limit);
}

/**
 * Parse a natural language workflow description into a plugin config hint.
 *
 * E.g., "Send invoice reminders 7 days after due date" →
 *   { pluginId: 'invoice-overdue-escalation', config: { firstReminderDays: 7 } }
 */
export function parseNlConfig(
  description: string,
): { pluginId: string; config: Record<string, unknown> } | null {
  const result = nlSearchPlugins(description, 1);
  const plugin = result.plugins[0];
  if (!plugin) return null;

  const config: Record<string, unknown> = { ...plugin.defaultConfig };

  // Extract numbers from the description and try to map to config fields
  const numbers = description.match(/\d+/g);
  const firstNumber = numbers?.[0];
  if (firstNumber && plugin.configSchema.length > 0) {
    const numericField = plugin.configSchema.find((f) => f.type === 'number');
    if (numericField) {
      config[numericField.key] = parseInt(firstNumber, 10);
    }
  }

  return { pluginId: plugin.id, config };
}
