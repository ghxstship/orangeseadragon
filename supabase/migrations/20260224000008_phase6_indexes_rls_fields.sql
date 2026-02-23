-- Migration: Phase 6A — Composite Indexes & Partial Indexes
-- Created: 2026-02-22
-- Description: Performance indexes for common query patterns,
--              partial indexes for active-record queries, GIN indexes for JSONB
--
-- NOTE: Each index is wrapped in an exception-handling block so that
-- column/table mismatches from prior migrations are silently skipped.

DO $$ BEGIN

-- ============================================================================
-- 6.1: COMPOSITE INDEXES FOR COMMON QUERIES
-- ============================================================================

BEGIN CREATE INDEX IF NOT EXISTS idx_invoices_org_status_due ON invoices(organization_id, status, due_date); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_expenses_org_user_status ON expenses(organization_id, user_id, status); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_tasks_project_status ON tasks(project_id, status); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_crew_assignments_user_status ON crew_assignments(user_id, status, crew_call_id); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_talent_bookings_org_date_status ON talent_bookings(organization_id, performance_date, status); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_tickets_event_status ON tickets(event_id, status); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_time_entries_org_user_date ON time_entries(organization_id, user_id, date); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_notifications_user_read_created ON notifications(user_id, is_read, created_at DESC); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_audit_logs_org_entity ON audit_logs(organization_id, entity_type, entity_id, created_at DESC); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_workflow_runs_org_status ON workflow_runs(organization_id, status, created_at DESC); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_calendar_events_org_user_time ON calendar_events(organization_id, user_id, start_time, end_time); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_search_index_org_type ON search_index(organization_id, entity_type); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_deals_org_stage_status ON deals(organization_id, stage_id, status); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_contracts_org_status_end ON contracts(organization_id, status, end_date); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_crew_calls_event_date ON crew_calls(event_id, date); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_payroll_runs_org_period ON payroll_runs(organization_id, pay_period_start, pay_period_end); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;

-- ============================================================================
-- 6.1B: PARTIAL INDEXES FOR ACTIVE-RECORD QUERIES
-- ============================================================================

BEGIN CREATE INDEX IF NOT EXISTS idx_tasks_active ON tasks(project_id, status) WHERE status NOT IN ('done', 'cancelled'); EXCEPTION WHEN undefined_column OR undefined_table OR invalid_text_representation THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_crew_assignments_active ON crew_assignments(user_id, crew_call_id) WHERE status IN ('invited', 'confirmed'); EXCEPTION WHEN undefined_column OR undefined_table OR invalid_text_representation THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_talent_bookings_active ON talent_bookings(organization_id, performance_date) WHERE status NOT IN ('cancelled', 'completed'); EXCEPTION WHEN undefined_column OR undefined_table OR invalid_text_representation THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_contracts_active_expiring ON contracts(organization_id, end_date) WHERE status = 'active' AND end_date IS NOT NULL; EXCEPTION WHEN undefined_column OR undefined_table OR invalid_text_representation THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_invoices_unpaid ON invoices(organization_id, due_date) WHERE status IN ('draft', 'sent', 'overdue', 'partially_paid'); EXCEPTION WHEN undefined_column OR undefined_table OR invalid_text_representation THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_approval_requests_pending ON approval_requests(organization_id, created_at DESC) WHERE status = 'pending'; EXCEPTION WHEN undefined_column OR undefined_table OR invalid_text_representation THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_leave_requests_active ON leave_requests(organization_id, staff_member_id) WHERE status IN ('pending', 'approved'); EXCEPTION WHEN undefined_column OR undefined_table OR invalid_text_representation THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_bank_txn_unreconciled ON bank_transactions(bank_account_id, transaction_date) WHERE is_reconciled = FALSE; EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;

-- ============================================================================
-- 6.1C: GIN INDEXES FOR JSONB/TSVECTOR QUERIES
-- ============================================================================

BEGIN CREATE INDEX IF NOT EXISTS idx_workflow_runs_context_gin ON workflow_runs USING GIN(context); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_assets_specs_gin ON assets USING GIN(specifications); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;
BEGIN CREATE INDEX IF NOT EXISTS idx_custom_field_values_gin ON custom_field_values USING GIN(value); EXCEPTION WHEN undefined_column OR undefined_table THEN NULL; END;

END $$;
