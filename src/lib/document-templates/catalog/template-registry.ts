/**
 * Document Template Registry — SSOT Type Definitions
 *
 * Defines the document template catalog data model. Each DocumentTemplateDefinition
 * is a discoverable, installable template that can be customized at four scopes
 * (organization, department, team, individual) and rendered into documents.
 *
 * Architecturally parallel to WorkflowPlugin in src/lib/workflows/catalog/plugin-registry.ts
 */

// ── Enums ────────────────────────────────────────────────────────────────

export type TemplateDepartment =
  | 'productions'
  | 'finance'
  | 'people'
  | 'business'
  | 'operations'
  | 'assets'
  | 'compliance'
  | 'core'
  | 'network'
  | 'procurement'
  | 'analytics'
  | 'support';

export type TemplateCategory =
  | 'contract'
  | 'proposal'
  | 'report'
  | 'form'
  | 'letter'
  | 'memo'
  | 'certificate'
  | 'checklist'
  | 'plan'
  | 'policy'
  | 'agreement'
  | 'invoice_doc'
  | 'statement'
  | 'notice'
  | 'schedule'
  | 'specification'
  | 'manual'
  | 'guide'
  | 'brief'
  | 'assessment'
  | 'log'
  | 'receipt'
  | 'permit';

export type OutputFormat = 'pdf' | 'docx' | 'html' | 'email';

export type ReadinessStatus = 'ready' | 'needs_customization' | 'framework_only';

export type CascadeScope = 'system' | 'organization' | 'department' | 'team' | 'individual';

// ── Content Schema Types ─────────────────────────────────────────────────

export type SectionContentType = 'richtext' | 'table' | 'signature_block' | 'image' | 'divider';

export interface DocumentSection {
  key: string;
  label: string;
  description?: string;
  required: boolean;
  lockable: boolean;
  contentType: SectionContentType;
  defaultContent: string;
}

export type VariableType = 'text' | 'number' | 'date' | 'currency' | 'select' | 'boolean' | 'entity_ref';

export interface DocumentVariable {
  key: string;
  label: string;
  type: VariableType;
  required: boolean;
  default?: unknown;
  options?: { label: string; value: string }[];
  entityRef?: { entity: string; display: string };
  description?: string;
  lockable: boolean;
}

export type PageSize = 'letter' | 'a4' | 'legal';
export type PageOrientation = 'portrait' | 'landscape';

export interface DocumentLayout {
  pageSize: PageSize;
  orientation: PageOrientation;
  margins: { top: number; right: number; bottom: number; left: number };
  header: boolean;
  footer: boolean;
  pageNumbers: boolean;
  watermark?: string;
}

export interface DocumentContentSchema {
  sections: DocumentSection[];
  variables: DocumentVariable[];
  layout: DocumentLayout;
}

// ── Approval Config ──────────────────────────────────────────────────────

export interface ApprovalConfig {
  required: boolean;
  approverRoles: string[];
  requiredApprovals: number;
  autoApproveForRoles?: string[];
}

// ── Template Definition Interface ────────────────────────────────────────

export interface DocumentTemplateDefinition {
  /** Unique template identifier (e.g. "tech-rider") */
  id: string;
  /** Catalog number (1–134) */
  catalogNumber: number;
  /** URL-safe slug */
  slug: string;
  /** Human-readable name */
  name: string;
  /** One-line description */
  description: string;
  /** Extended description for detail page */
  longDescription?: string;
  /** Owning department */
  department: TemplateDepartment;
  /** Functional team within the department */
  team: string;
  /** Primary category */
  category: TemplateCategory;
  /** Optional subcategory */
  subcategory?: string;
  /** Searchable tags */
  tags: string[];
  /** Lucide icon name */
  icon: string;
  /** Supported output formats */
  outputFormats: OutputFormat[];
  /** Deployment readiness */
  readinessStatus: ReadinessStatus;
  /** Entities this template can be generated from */
  entityBindings: string[];
  /** Structured content schema */
  contentSchema: DocumentContentSchema;
  /** Default approval configuration */
  approvalConfig: ApprovalConfig;
  /** Estimated page count */
  estimatedPages: number;
  /** Industry relevance tags */
  industryRelevance: string[];
  /** Compliance relevance tags */
  complianceRelevance?: string[];
}

// ── Department Metadata ──────────────────────────────────────────────────

export interface TemplateDepartmentMeta {
  id: TemplateDepartment;
  label: string;
  description: string;
  icon: string;
  color: string;
}

export const TEMPLATE_DEPARTMENTS: TemplateDepartmentMeta[] = [
  { id: 'productions', label: 'Productions', description: 'Events & Show Ops', icon: 'Clapperboard', color: 'bg-orange-500' },
  { id: 'finance', label: 'Finance', description: 'AR, AP, Budget & Payroll', icon: 'DollarSign', color: 'bg-emerald-500' },
  { id: 'people', label: 'People', description: 'HR & Workforce', icon: 'Users', color: 'bg-violet-500' },
  { id: 'business', label: 'Business', description: 'CRM, Sales & Marketing', icon: 'Briefcase', color: 'bg-blue-500' },
  { id: 'operations', label: 'Operations', description: 'Venues & Logistics', icon: 'Settings', color: 'bg-slate-500' },
  { id: 'assets', label: 'Assets', description: 'Inventory & Maintenance', icon: 'Package', color: 'bg-amber-500' },
  { id: 'compliance', label: 'Compliance', description: 'Risk & Governance', icon: 'Shield', color: 'bg-red-500' },
  { id: 'core', label: 'Core', description: 'Tasks & Documents', icon: 'Layers', color: 'bg-indigo-500' },
  { id: 'network', label: 'Network', description: 'Community', icon: 'Globe', color: 'bg-pink-500' },
  { id: 'procurement', label: 'Procurement', description: 'Vendor Management', icon: 'ShoppingCart', color: 'bg-teal-500' },
  { id: 'analytics', label: 'Analytics', description: 'BI & Reporting', icon: 'BarChart3', color: 'bg-cyan-500' },
  { id: 'support', label: 'Support', description: 'Client Service', icon: 'Headphones', color: 'bg-fuchsia-500' },
];

export const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  contract: 'Contract',
  proposal: 'Proposal',
  report: 'Report',
  form: 'Form',
  letter: 'Letter',
  memo: 'Memo',
  certificate: 'Certificate',
  checklist: 'Checklist',
  plan: 'Plan',
  policy: 'Policy',
  agreement: 'Agreement',
  invoice_doc: 'Invoice Document',
  statement: 'Statement',
  notice: 'Notice',
  schedule: 'Schedule',
  specification: 'Specification',
  manual: 'Manual',
  guide: 'Guide',
  brief: 'Brief',
  assessment: 'Assessment',
  log: 'Log',
  receipt: 'Receipt',
  permit: 'Permit',
};

export const READINESS_LABELS: Record<ReadinessStatus, { label: string; color: string }> = {
  ready: { label: 'Ready', color: 'text-semantic-success' },
  needs_customization: { label: 'Needs Customization', color: 'text-semantic-warning' },
  framework_only: { label: 'Framework Only', color: 'text-destructive' },
};
