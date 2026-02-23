/**
 * Document Template Cascade — Type Definitions
 *
 * Defines the multi-level customization cascade for document templates.
 * Resolution order (highest priority wins):
 *   1. individual   — user's personal override
 *   2. team         — team-level customization
 *   3. department   — department-level customization
 *   4. organization — org-level branding/defaults
 *   5. system       — platform-shipped default (read-only)
 */

import type { ApprovalConfig, CascadeScope } from '../catalog/template-registry';

export interface CascadeContext {
  organizationId: string;
  departmentId?: string;
  teamId?: string;
  userId: string;
}

export interface TemplateOverride {
  id: string;
  definitionId: string;
  organizationId: string;
  scope: CascadeScope;
  scopeId: string | null;
  nameOverride: string | null;
  contentOverrides: Record<string, string>;
  variableOverrides: Record<string, unknown>;
  stylingOverrides: Record<string, unknown>;
  approvalOverrides: Partial<ApprovalConfig>;
  lockedFields: string[];
  isActive: boolean;
  isDefault: boolean;
}

export interface ResolvedTemplate {
  definitionId: string;
  name: string;
  content: Record<string, string>;
  variables: Record<string, unknown>;
  styling: Record<string, unknown>;
  approvalConfig: ApprovalConfig;
  lockedFields: string[];
  /** Maps each field key to the scope that provided its value */
  sourceMap: Record<string, CascadeScope>;
}

export interface TemplateOutput {
  id: string;
  instanceId: string;
  definitionId: string;
  organizationId: string;
  createdBy: string;
  entityType: string | null;
  entityId: string | null;
  title: string;
  resolvedContent: Record<string, string>;
  resolvedVariables: Record<string, unknown>;
  outputFormat: string;
  fileUrl: string | null;
  fileSize: number | null;
  status: 'draft' | 'pending_approval' | 'approved' | 'sent' | 'archived';
  approvedBy: string | null;
  approvedAt: string | null;
  sentAt: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}
