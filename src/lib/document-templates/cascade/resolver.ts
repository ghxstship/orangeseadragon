/**
 * Document Template Cascade Resolver
 *
 * Resolves effective template content by walking the cascade:
 *   individual → team → department → organization → system
 *
 * First non-null value wins per field, unless a higher scope has locked it.
 * Mirrors the pattern in src/lib/services/preference-cascade.service.ts
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { DocumentTemplateDefinition, ApprovalConfig, CascadeScope } from '../catalog/template-registry';
import type { CascadeContext, TemplateOverride, ResolvedTemplate } from './types';

const SCOPE_PRIORITY: CascadeScope[] = ['individual', 'team', 'department', 'organization', 'system'];

function scopeIdForContext(scope: CascadeScope, ctx: CascadeContext): string | null {
  switch (scope) {
    case 'individual': return ctx.userId;
    case 'team': return ctx.teamId ?? null;
    case 'department': return ctx.departmentId ?? null;
    case 'organization': return ctx.organizationId;
    case 'system': return null;
    default: return null;
  }
}

export class TemplateCascadeResolver {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Resolve the effective template by merging overrides from all applicable scopes.
   */
  async resolve(
    definition: DocumentTemplateDefinition,
    ctx: CascadeContext,
  ): Promise<ResolvedTemplate> {
    const overrides = await this.fetchOverrides(definition.id, ctx);

    // Build scope buckets
    const buckets = new Map<CascadeScope, TemplateOverride>();
    for (const override of overrides) {
      if (!override.isActive) continue;
      const expectedScopeId = scopeIdForContext(override.scope, ctx);
      if (override.scope !== 'organization' && override.scopeId !== expectedScopeId) continue;
      buckets.set(override.scope, override);
    }

    // Collect all locked fields from higher scopes
    const lockedFields = new Set<string>();
    for (const scope of ['organization', 'department', 'team'] as CascadeScope[]) {
      const bucket = buckets.get(scope);
      if (bucket?.lockedFields) {
        for (const field of bucket.lockedFields) {
          lockedFields.add(field);
        }
      }
    }

    // Resolve name
    let resolvedName = definition.name;
    const nameSourceMap: Record<string, CascadeScope> = {};
    for (const scope of SCOPE_PRIORITY) {
      if (scope === 'system') break;
      const bucket = buckets.get(scope);
      if (bucket?.nameOverride) {
        resolvedName = bucket.nameOverride;
        nameSourceMap['name'] = scope;
        break;
      }
    }
    if (!nameSourceMap['name']) nameSourceMap['name'] = 'system';

    // Resolve content sections
    const resolvedContent: Record<string, string> = {};
    const sourceMap: Record<string, CascadeScope> = { ...nameSourceMap };

    for (const section of definition.contentSchema.sections) {
      const fieldKey = `content.${section.key}`;
      if (lockedFields.has(fieldKey)) {
        // Find the locking scope's value
        for (const scope of SCOPE_PRIORITY) {
          if (scope === 'system') {
            resolvedContent[section.key] = section.defaultContent;
            sourceMap[fieldKey] = 'system';
            break;
          }
          const bucket = buckets.get(scope);
          const val = bucket?.contentOverrides[section.key];
          if (bucket?.lockedFields?.includes(fieldKey) && val) {
            resolvedContent[section.key] = val;
            sourceMap[fieldKey] = scope;
            break;
          }
        }
      } else {
        let found = false;
        for (const scope of SCOPE_PRIORITY) {
          if (scope === 'system') break;
          const bucket = buckets.get(scope);
          const sectionVal = bucket?.contentOverrides[section.key];
          if (sectionVal) {
            resolvedContent[section.key] = sectionVal;
            sourceMap[fieldKey] = scope;
            found = true;
            break;
          }
        }
        if (!found) {
          resolvedContent[section.key] = section.defaultContent;
          sourceMap[fieldKey] = 'system';
        }
      }
    }

    // Resolve variables
    const resolvedVariables: Record<string, unknown> = {};
    for (const variable of definition.contentSchema.variables) {
      const fieldKey = `variable.${variable.key}`;
      if (lockedFields.has(fieldKey)) {
        for (const scope of SCOPE_PRIORITY) {
          if (scope === 'system') {
            resolvedVariables[variable.key] = variable.default ?? null;
            sourceMap[fieldKey] = 'system';
            break;
          }
          const bucket = buckets.get(scope);
          if (bucket?.lockedFields?.includes(fieldKey) && bucket.variableOverrides[variable.key] !== undefined) {
            resolvedVariables[variable.key] = bucket.variableOverrides[variable.key];
            sourceMap[fieldKey] = scope;
            break;
          }
        }
      } else {
        let found = false;
        for (const scope of SCOPE_PRIORITY) {
          if (scope === 'system') break;
          const bucket = buckets.get(scope);
          if (bucket?.variableOverrides[variable.key] !== undefined) {
            resolvedVariables[variable.key] = bucket.variableOverrides[variable.key];
            sourceMap[fieldKey] = scope;
            found = true;
            break;
          }
        }
        if (!found) {
          resolvedVariables[variable.key] = variable.default ?? null;
          sourceMap[fieldKey] = 'system';
        }
      }
    }

    // Resolve styling
    const resolvedStyling: Record<string, unknown> = {};
    for (const scope of [...SCOPE_PRIORITY].reverse()) {
      if (scope === 'system') continue;
      const bucket = buckets.get(scope);
      if (bucket?.stylingOverrides) {
        Object.assign(resolvedStyling, bucket.stylingOverrides);
      }
    }

    // Resolve approval config
    let resolvedApproval: ApprovalConfig = { ...definition.approvalConfig };
    for (const scope of SCOPE_PRIORITY) {
      if (scope === 'system') break;
      const bucket = buckets.get(scope);
      if (bucket?.approvalOverrides && Object.keys(bucket.approvalOverrides).length > 0) {
        resolvedApproval = { ...resolvedApproval, ...bucket.approvalOverrides };
        break;
      }
    }

    return {
      definitionId: definition.id,
      name: resolvedName,
      content: resolvedContent,
      variables: resolvedVariables,
      styling: resolvedStyling,
      approvalConfig: resolvedApproval,
      lockedFields: Array.from(lockedFields),
      sourceMap,
    };
  }

  private async fetchOverrides(
    definitionId: string,
    ctx: CascadeContext,
  ): Promise<TemplateOverride[]> {
    const scopeIds = [ctx.organizationId, ctx.departmentId, ctx.teamId, ctx.userId].filter(Boolean);

    const { data, error } = await this.supabase
      .from('document_template_instances')
      .select('*')
      .eq('definition_id', definitionId)
      .eq('organization_id', ctx.organizationId)
      .in('scope_id', scopeIds);

    if (error || !data) return [];

    return data.map((row) => ({
      id: row.id,
      definitionId: row.definition_id,
      organizationId: row.organization_id,
      scope: row.scope as CascadeScope,
      scopeId: row.scope_id,
      nameOverride: row.name_override,
      contentOverrides: (row.content_overrides as Record<string, string>) ?? {},
      variableOverrides: (row.variable_overrides as Record<string, unknown>) ?? {},
      stylingOverrides: (row.styling_overrides as Record<string, unknown>) ?? {},
      approvalOverrides: (row.approval_overrides as Partial<ApprovalConfig>) ?? {},
      lockedFields: (row.locked_fields as string[]) ?? [],
      isActive: row.is_active ?? true,
      isDefault: row.is_default ?? false,
    }));
  }
}
