/**
 * Workflow Plugin Registry — SSOT Type Definitions
 *
 * Defines the plugin catalog data model. Each WorkflowPlugin is a discoverable,
 * installable automation that maps to a WorkflowTemplate for execution.
 */

// ── Enums ────────────────────────────────────────────────────────────────

export type PluginDepartment =
  | 'business'
  | 'finance'
  | 'people'
  | 'productions'
  | 'operations'
  | 'assets'
  | 'analytics'
  | 'core'
  | 'network'
  | 'procurement'
  | 'compliance'
  | 'support';

export type AiAutomationType =
  | 'rule_based'
  | 'scheduled_intelligence'
  | 'nlp_text'
  | 'predictive_analytics'
  | 'matching_optimization'
  | 'guided_sequence'
  | 'template_generation'
  | 'content_generation'
  | 'anomaly_detection'
  | 'simulation';

export type TurnkeyStatus = 'ready' | 'needs_integration' | 'custom_build';

// ── Plugin Interface ─────────────────────────────────────────────────────

export interface PluginConfigField {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'select' | 'multiselect' | 'cron' | 'email' | 'json';
  description?: string;
  required: boolean;
  default?: unknown;
  options?: { label: string; value: string }[];
  min?: number;
  max?: number;
  placeholder?: string;
}

export interface WorkflowPlugin {
  /** Unique plugin identifier (e.g. "lead-scoring-automation") */
  id: string;
  /** Catalog number from the prompt (1–140) */
  catalogNumber: number;
  /** Human-readable name */
  name: string;
  /** One-line description */
  description: string;
  /** Extended description for detail page */
  longDescription?: string;
  /** Owning department */
  department: PluginDepartment;
  /** Functional team within the department */
  team: string;
  /** RBAC roles that trigger or own this workflow */
  primaryRoles: string[];
  /** AI capability that powers this plugin */
  aiAutomationType: AiAutomationType;
  /** Deployment readiness */
  turnkeyStatus: TurnkeyStatus;
  /** Category for grouping (maps to WorkflowTemplate.category) */
  category: string;
  /** Searchable tags */
  tags: string[];
  /** Lucide icon name */
  icon: string;
  /** ID of the backing WorkflowTemplate (if exists) */
  templateId?: string;
  /** User-configurable fields */
  configSchema: PluginConfigField[];
  /** Default configuration values */
  defaultConfig: Record<string, unknown>;
  /** Estimated impact description */
  estimatedImpact?: string;
  /** Trigger type hint */
  triggerType: 'manual' | 'schedule' | 'event' | 'webhook' | 'condition';
  /** Event type for event-triggered plugins */
  triggerEvent?: string;
  /** Cron expression for schedule-triggered plugins */
  triggerCron?: string;
}

// ── Department Metadata ──────────────────────────────────────────────────

export interface DepartmentMeta {
  id: PluginDepartment;
  label: string;
  description: string;
  icon: string;
  color: string;
}

export const DEPARTMENTS: DepartmentMeta[] = [
  { id: 'business', label: 'Business', description: 'CRM, Sales & Marketing', icon: 'Briefcase', color: 'bg-blue-500' },
  { id: 'finance', label: 'Finance', description: 'AR, AP, Budget & Payroll', icon: 'DollarSign', color: 'bg-emerald-500' },
  { id: 'people', label: 'People', description: 'HR & Workforce', icon: 'Users', color: 'bg-violet-500' },
  { id: 'productions', label: 'Productions', description: 'Events & Show Ops', icon: 'Clapperboard', color: 'bg-orange-500' },
  { id: 'operations', label: 'Operations', description: 'Venues & Logistics', icon: 'Settings', color: 'bg-slate-500' },
  { id: 'assets', label: 'Assets', description: 'Inventory & Maintenance', icon: 'Package', color: 'bg-amber-500' },
  { id: 'analytics', label: 'Analytics', description: 'BI & Reporting', icon: 'BarChart3', color: 'bg-cyan-500' },
  { id: 'core', label: 'Core', description: 'Tasks & Documents', icon: 'Layers', color: 'bg-indigo-500' },
  { id: 'network', label: 'Network', description: 'Community', icon: 'Globe', color: 'bg-pink-500' },
  { id: 'procurement', label: 'Procurement', description: 'Vendor Management', icon: 'ShoppingCart', color: 'bg-teal-500' },
  { id: 'compliance', label: 'Compliance', description: 'Risk & Governance', icon: 'Shield', color: 'bg-red-500' },
  { id: 'support', label: 'Support', description: 'Client Service', icon: 'Headphones', color: 'bg-fuchsia-500' },
];

export const AI_AUTOMATION_LABELS: Record<AiAutomationType, string> = {
  rule_based: 'Rule-Based Automation',
  scheduled_intelligence: 'Scheduled Intelligence',
  nlp_text: 'NLP / Text Analysis',
  predictive_analytics: 'Predictive Analytics',
  matching_optimization: 'Matching & Optimization',
  guided_sequence: 'Guided Sequence',
  template_generation: 'Template Generation',
  content_generation: 'Content Generation',
  anomaly_detection: 'Anomaly Detection',
  simulation: 'Simulation & Modeling',
};

export const TURNKEY_LABELS: Record<TurnkeyStatus, { label: string; emoji: string; color: string }> = {
  ready: { label: 'Ready', emoji: '🟢', color: 'text-semantic-success' },
  needs_integration: { label: 'Needs Integration', emoji: '🟡', color: 'text-semantic-warning' },
  custom_build: { label: 'Custom Build', emoji: '🔴', color: 'text-destructive' },
};
