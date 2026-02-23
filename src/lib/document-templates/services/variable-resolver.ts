/**
 * Variable Resolver Service
 *
 * Resolves template variables by fetching entity data from Supabase
 * and mapping entity fields to template merge variables.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { DocumentVariable } from '../catalog/template-registry';

export interface VariableResolutionContext {
  organizationId: string;
  entityType?: string;
  entityId?: string;
  userOverrides?: Record<string, unknown>;
}

export interface ResolvedVariables {
  values: Record<string, unknown>;
  missing: string[];
  errors: string[];
}

const ENTITY_TABLE_MAP: Record<string, string> = {
  event: 'events',
  venue: 'venues',
  project: 'projects',
  invoice: 'invoices',
  quote: 'quotes',
  deal: 'deals',
  company: 'companies',
  contact: 'contacts',
  employee_profile: 'employee_profiles',
  asset: 'assets',
  purchase_order: 'purchase_orders',
  expense: 'expenses',
  budget: 'budgets',
  contract: 'contracts',
  settlement: 'settlements',
  support_ticket: 'support_tickets',
  leave_request: 'leave_requests',
  performance_review: 'performance_reviews',
  payroll_run: 'payroll_runs',
  campaign: 'campaigns',
  shipment: 'shipments',
  work_order: 'work_orders',
  training: 'trainings',
  reservation: 'reservations',
  permit: 'permits',
  inspection: 'inspections',
  maintenance: 'maintenance_records',
  payment: 'payments',
  credit_note: 'credit_notes',
  candidate: 'candidates',
  partner: 'partners',
  talent_booking: 'talent_bookings',
  crew_rate_card: 'crew_rate_cards',
  onboarding_instance: 'onboarding_instances',
  offboarding_instance: 'offboarding_instances',
  daily_site_report: 'daily_site_reports',
  travel_request: 'travel_requests',
  catering: 'caterings',
  certificate_of_insurance: 'certificates_of_insurance',
  insurance: 'insurance_policies',
  incident: 'incidents',
  approval: 'approvals',
  rfp_response: 'rfp_responses',
  asset_transfer: 'asset_transfers',
  asset_kit: 'asset_kits',
};

export class VariableResolverService {
  constructor(private supabase: SupabaseClient) {}

  async resolve(
    variables: DocumentVariable[],
    ctx: VariableResolutionContext,
  ): Promise<ResolvedVariables> {
    const values: Record<string, unknown> = {};
    const missing: string[] = [];
    const errors: string[] = [];

    // Fetch entity data if entity binding is provided
    let entityData: Record<string, unknown> = {};
    if (ctx.entityType && ctx.entityId) {
      const tableName = ENTITY_TABLE_MAP[ctx.entityType];
      if (tableName) {
        try {
          const { data, error } = await this.supabase
            .from(tableName)
            .select('*')
            .eq('id', ctx.entityId)
            .eq('organization_id', ctx.organizationId)
            .single();

          if (error) {
            errors.push(`Failed to fetch ${ctx.entityType}: ${error.message}`);
          } else if (data) {
            entityData = data as Record<string, unknown>;
          }
        } catch (err) {
          errors.push(`Error fetching ${ctx.entityType}: ${String(err)}`);
        }
      }
    }

    // Resolve each variable
    for (const variable of variables) {
      // User overrides take highest priority
      if (ctx.userOverrides && ctx.userOverrides[variable.key] !== undefined) {
        values[variable.key] = ctx.userOverrides[variable.key];
        continue;
      }

      // Try to auto-resolve from entity data
      const autoResolved = this.autoResolveFromEntity(variable, entityData);
      if (autoResolved !== undefined) {
        values[variable.key] = autoResolved;
        continue;
      }

      // Use default value if available
      if (variable.default !== undefined) {
        values[variable.key] = variable.default;
        continue;
      }

      // Track missing required variables
      if (variable.required) {
        missing.push(variable.key);
      }
      values[variable.key] = null;
    }

    return { values, missing, errors };
  }

  private autoResolveFromEntity(
    variable: DocumentVariable,
    entityData: Record<string, unknown>,
  ): unknown {
    if (!entityData || Object.keys(entityData).length === 0) return undefined;

    // Direct field match
    if (entityData[variable.key] !== undefined) {
      return entityData[variable.key];
    }

    // Common field name mappings
    const fieldMappings: Record<string, string[]> = {
      event_name: ['name', 'title', 'event_name'],
      project_name: ['name', 'title', 'project_name'],
      client_name: ['company_name', 'client_name', 'name'],
      vendor_name: ['vendor_name', 'supplier_name', 'name'],
      employee_name: ['full_name', 'name', 'employee_name'],
      venue_name: ['name', 'venue_name'],
      venue_address: ['address', 'full_address', 'venue_address'],
      event_date: ['start_date', 'event_date', 'date'],
      start_date: ['start_date', 'starts_at', 'begin_date'],
      end_date: ['end_date', 'ends_at', 'finish_date'],
      total: ['total', 'total_amount', 'amount'],
      subtotal: ['subtotal', 'sub_total'],
      description: ['description', 'notes', 'summary'],
    };

    const candidates = fieldMappings[variable.key];
    if (candidates) {
      for (const candidate of candidates) {
        if (entityData[candidate] !== undefined && entityData[candidate] !== null) {
          return entityData[candidate];
        }
      }
    }

    return undefined;
  }
}
