-- Migration: Phase 5 — CRM Enhancement, Banking, Recurring Invoices, Lookup Values
-- Created: 2026-02-22
-- Description: Missing CRM fields, cross-module relationships, bank accounts,
--              bank transactions, reconciliation, recurring invoices, credit notes,
--              configurable lookup values

-- ============================================================================
-- 5.1: CRM FIELD ENHANCEMENTS
-- ============================================================================

-- companies: corporate hierarchy, classification, defaults
ALTER TABLE companies ADD COLUMN IF NOT EXISTS parent_company_id UUID;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS duns_number VARCHAR(20);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS sic_code VARCHAR(10);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS naics_code VARCHAR(10);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS number_of_locations INTEGER;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS founded_year INTEGER;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS ownership_type VARCHAR(50);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS credit_rating VARCHAR(20);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS payment_terms_default INTEGER DEFAULT 30;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS preferred_currency CHAR(3) DEFAULT 'USD';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS billing_address_id UUID;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS shipping_address_id UUID;
CREATE INDEX IF NOT EXISTS idx_companies_parent ON companies(parent_company_id);

-- deals: pipeline, weighted value, champion/decision maker, activity tracking
ALTER TABLE deals ADD COLUMN IF NOT EXISTS weighted_value DECIMAL(14, 2);
ALTER TABLE deals ADD COLUMN IF NOT EXISTS champion_contact_id UUID;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS decision_maker_contact_id UUID;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS next_step TEXT;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS next_step_date DATE;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS days_in_stage INTEGER DEFAULT 0;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS last_activity_date TIMESTAMPTZ;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS competitor_notes TEXT;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS loss_reason VARCHAR(255);
ALTER TABLE deals ADD COLUMN IF NOT EXISTS loss_competitor VARCHAR(255);
CREATE INDEX IF NOT EXISTS idx_deals_champion ON deals(champion_contact_id);
CREATE INDEX IF NOT EXISTS idx_deals_decision_maker ON deals(decision_maker_contact_id);
CREATE INDEX IF NOT EXISTS idx_deals_next_step_date ON deals(next_step_date) WHERE next_step_date IS NOT NULL;

-- activities: duration, location, recording, attendees
ALTER TABLE activities ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS location VARCHAR(500);
ALTER TABLE activities ADD COLUMN IF NOT EXISTS call_recording_url TEXT;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS email_thread_id VARCHAR(255);
ALTER TABLE activities ADD COLUMN IF NOT EXISTS meeting_link TEXT;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS outcome VARCHAR(100);
ALTER TABLE activities ADD COLUMN IF NOT EXISTS sentiment VARCHAR(20);

-- proposals: e-signature, template
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS template_id UUID;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS sections JSONB DEFAULT '[]';
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS e_signature_status VARCHAR(20);
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS e_signature_provider VARCHAR(50);
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS e_signature_envelope_id VARCHAR(255);
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS signed_at TIMESTAMPTZ;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS counter_signed_at TIMESTAMPTZ;
ALTER TABLE proposals ADD COLUMN IF NOT EXISTS signed_document_url TEXT;

-- campaign_deals junction for attribution
CREATE TABLE IF NOT EXISTS campaign_deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    attribution_type VARCHAR(50) DEFAULT 'influenced' CHECK (attribution_type IN ('sourced', 'influenced', 'last_touch')),
    attribution_percent DECIMAL(5, 2) DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(campaign_id, deal_id)
);

CREATE INDEX IF NOT EXISTS idx_campaign_deals_campaign ON campaign_deals(campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_deals_deal ON campaign_deals(deal_id);

ALTER TABLE campaign_deals ENABLE ROW LEVEL SECURITY;
CREATE POLICY campaign_deals_org ON campaign_deals FOR ALL
    USING (campaign_id IN (SELECT id FROM campaigns WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- ============================================================================
-- 5.2: BANKING & RECONCILIATION ENHANCEMENTS
-- (bank_accounts, bank_transactions, bank_reconciliations already exist from 00024)
-- ============================================================================

-- Add missing columns to bank_accounts
ALTER TABLE bank_accounts ADD COLUMN IF NOT EXISTS swift_code VARCHAR(11);
ALTER TABLE bank_accounts ADD COLUMN IF NOT EXISTS iban VARCHAR(34);
ALTER TABLE bank_accounts ADD COLUMN IF NOT EXISTS available_balance DECIMAL(14, 2) DEFAULT 0;
ALTER TABLE bank_accounts ADD COLUMN IF NOT EXISTS last_reconciled_balance DECIMAL(14, 2);
ALTER TABLE bank_accounts ADD COLUMN IF NOT EXISTS plaid_account_id VARCHAR(255);
ALTER TABLE bank_accounts ADD COLUMN IF NOT EXISTS plaid_access_token_encrypted TEXT;
ALTER TABLE bank_accounts ADD COLUMN IF NOT EXISTS stripe_bank_account_id VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_bank_accounts_org ON bank_accounts(organization_id);
CREATE INDEX IF NOT EXISTS idx_bank_accounts_active ON bank_accounts(organization_id, is_active) WHERE is_active = TRUE;

-- Add missing columns to bank_transactions
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS organization_id UUID;
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS posted_date DATE;
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS running_balance DECIMAL(14, 2);
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS category VARCHAR(100);
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS check_number VARCHAR(20);
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS reconciled_at TIMESTAMPTZ;
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS reconciled_by UUID;
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS matched_invoice_id UUID;
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS matched_expense_id UUID;
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS matched_payment_id UUID;
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS plaid_transaction_id VARCHAR(255);
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS import_source VARCHAR(50);
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS import_batch_id UUID;
ALTER TABLE bank_transactions ADD COLUMN IF NOT EXISTS notes TEXT;

CREATE INDEX IF NOT EXISTS idx_bank_transactions_account ON bank_transactions(bank_account_id);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_date ON bank_transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_reconciled ON bank_transactions(bank_account_id, is_reconciled) WHERE is_reconciled = FALSE;

-- Create reconciliation_sessions (new table, bank_reconciliations already exists but this is a different concept)
CREATE TABLE IF NOT EXISTS reconciliation_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    bank_account_id UUID NOT NULL REFERENCES bank_accounts(id) ON DELETE CASCADE,
    statement_date DATE NOT NULL,
    statement_balance DECIMAL(14, 2) NOT NULL,
    opening_balance DECIMAL(14, 2) NOT NULL,
    cleared_balance DECIMAL(14, 2) DEFAULT 0,
    difference DECIMAL(14, 2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'cancelled')),
    transactions_matched INTEGER DEFAULT 0,
    transactions_unmatched INTEGER DEFAULT 0,
    completed_at TIMESTAMPTZ,
    completed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_reconciliation_sessions_org ON reconciliation_sessions(organization_id);
CREATE INDEX IF NOT EXISTS idx_reconciliation_sessions_account ON reconciliation_sessions(bank_account_id);
CREATE INDEX IF NOT EXISTS idx_reconciliation_sessions_status ON reconciliation_sessions(status);

-- Wire payments.bank_account_id FK
DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'bank_account_id') THEN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
        WHERE tc.table_name = 'payments' AND kcu.column_name = 'bank_account_id' AND tc.constraint_type = 'FOREIGN KEY'
    ) THEN
        ALTER TABLE payments ADD CONSTRAINT fk_payments_bank_account FOREIGN KEY (bank_account_id) REFERENCES bank_accounts(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_payments_bank_account ON payments(bank_account_id);
    END IF;
END IF; END $$;

-- ============================================================================
-- 5.3: RECURRING INVOICES & CREDIT NOTES
-- ============================================================================

CREATE TABLE IF NOT EXISTS recurring_invoice_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
    template_name VARCHAR(255) NOT NULL,
    frequency VARCHAR(20) NOT NULL CHECK (frequency IN ('weekly', 'biweekly', 'monthly', 'quarterly', 'semi_annual', 'annual')),
    day_of_month INTEGER CHECK (day_of_month BETWEEN 1 AND 31),
    day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6),
    start_date DATE NOT NULL,
    end_date DATE,
    next_invoice_date DATE,
    payment_terms INTEGER DEFAULT 30,
    currency CHAR(3) DEFAULT 'USD',
    subtotal DECIMAL(14, 2) DEFAULT 0,
    tax_amount DECIMAL(14, 2) DEFAULT 0,
    total DECIMAL(14, 2) DEFAULT 0,
    line_items JSONB DEFAULT '[]',
    notes TEXT,
    auto_send BOOLEAN DEFAULT FALSE,
    auto_send_days_before INTEGER DEFAULT 0,
    invoices_generated INTEGER DEFAULT 0,
    last_generated_at TIMESTAMPTZ,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('draft', 'active', 'paused', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_recurring_invoices_org ON recurring_invoice_templates(organization_id);
CREATE INDEX IF NOT EXISTS idx_recurring_invoices_customer ON recurring_invoice_templates(customer_id);
CREATE INDEX IF NOT EXISTS idx_recurring_invoices_next ON recurring_invoice_templates(next_invoice_date) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_recurring_invoices_status ON recurring_invoice_templates(status);

-- Link invoices to recurring template
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'invoices' AND column_name = 'recurring_template_id') THEN
    ALTER TABLE invoices ADD COLUMN recurring_template_id UUID REFERENCES recurring_invoice_templates(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_invoices_recurring ON invoices(recurring_template_id);
END IF; END $$;

-- Credit Notes — table already exists from 00063_finance_data_gaps.sql
-- Add missing columns to existing table
ALTER TABLE credit_notes ADD COLUMN IF NOT EXISTS customer_id UUID;
ALTER TABLE credit_notes ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE credit_notes ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE credit_notes ADD COLUMN IF NOT EXISTS base_currency_amount DECIMAL(14, 2);
ALTER TABLE credit_notes ADD COLUMN IF NOT EXISTS applied_to_invoice_id UUID;
ALTER TABLE credit_notes ADD COLUMN IF NOT EXISTS applied_amount DECIMAL(14, 2) DEFAULT 0;
ALTER TABLE credit_notes ADD COLUMN IF NOT EXISTS remaining_credit DECIMAL(14, 2);

CREATE INDEX IF NOT EXISTS idx_credit_notes_org ON credit_notes(organization_id);
CREATE INDEX IF NOT EXISTS idx_credit_notes_invoice ON credit_notes(invoice_id);
CREATE INDEX IF NOT EXISTS idx_credit_notes_status ON credit_notes(status);

CREATE TABLE IF NOT EXISTS credit_note_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    credit_note_id UUID NOT NULL REFERENCES credit_notes(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity DECIMAL(12, 4) DEFAULT 1,
    unit_price DECIMAL(12, 4) NOT NULL,
    amount DECIMAL(14, 2) NOT NULL,
    tax_rate_id UUID REFERENCES tax_rates(id) ON DELETE SET NULL,
    tax_amount DECIMAL(12, 2) DEFAULT 0,
    invoice_line_item_id UUID REFERENCES invoice_line_items(id) ON DELETE SET NULL,
    line_number INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_credit_note_lines_note ON credit_note_lines(credit_note_id);

-- ============================================================================
-- 5.4: CONFIGURABLE LOOKUP VALUES
-- ============================================================================

CREATE TABLE IF NOT EXISTS lookup_values (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    lookup_type VARCHAR(100) NOT NULL,
    value VARCHAR(100) NOT NULL,
    label VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(20),
    icon VARCHAR(50),
    position INTEGER DEFAULT 0,
    is_default BOOLEAN DEFAULT FALSE,
    is_system BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}',
    parent_id UUID REFERENCES lookup_values(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(organization_id, lookup_type, value)
);

CREATE INDEX IF NOT EXISTS idx_lookup_values_org ON lookup_values(organization_id);
CREATE INDEX IF NOT EXISTS idx_lookup_values_type ON lookup_values(lookup_type);
CREATE INDEX IF NOT EXISTS idx_lookup_values_org_type ON lookup_values(organization_id, lookup_type, is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_lookup_values_parent ON lookup_values(parent_id);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reconciliation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_invoice_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_note_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE lookup_values ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS bank_accounts_org ON bank_accounts;
CREATE POLICY bank_accounts_org ON bank_accounts FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS bank_transactions_org ON bank_transactions;
CREATE POLICY bank_transactions_org ON bank_transactions FOR ALL
    USING (bank_account_id IN (SELECT id FROM bank_accounts WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));
DROP POLICY IF EXISTS reconciliation_sessions_org ON reconciliation_sessions;
CREATE POLICY reconciliation_sessions_org ON reconciliation_sessions FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS recurring_invoices_org ON recurring_invoice_templates;
CREATE POLICY recurring_invoices_org ON recurring_invoice_templates FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS credit_notes_org ON credit_notes;
CREATE POLICY credit_notes_org ON credit_notes FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS credit_note_lines_org ON credit_note_lines;
CREATE POLICY credit_note_lines_org ON credit_note_lines FOR ALL
    USING (credit_note_id IN (SELECT id FROM credit_notes WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));
DROP POLICY IF EXISTS lookup_values_org ON lookup_values;
CREATE POLICY lookup_values_org ON lookup_values FOR ALL
    USING (organization_id IS NULL OR organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================

DROP TRIGGER IF EXISTS update_bank_accounts_updated_at ON bank_accounts;
CREATE TRIGGER update_bank_accounts_updated_at BEFORE UPDATE ON bank_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_bank_transactions_updated_at ON bank_transactions;
CREATE TRIGGER update_bank_transactions_updated_at BEFORE UPDATE ON bank_transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_reconciliation_sessions_updated_at ON reconciliation_sessions;
CREATE TRIGGER update_reconciliation_sessions_updated_at BEFORE UPDATE ON reconciliation_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_recurring_invoices_updated_at ON recurring_invoice_templates;
CREATE TRIGGER update_recurring_invoices_updated_at BEFORE UPDATE ON recurring_invoice_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_credit_notes_updated_at ON credit_notes;
CREATE TRIGGER update_credit_notes_updated_at BEFORE UPDATE ON credit_notes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_lookup_values_updated_at ON lookup_values;
CREATE TRIGGER update_lookup_values_updated_at BEFORE UPDATE ON lookup_values FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
