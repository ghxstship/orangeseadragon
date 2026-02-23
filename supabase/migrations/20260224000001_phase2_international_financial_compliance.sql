-- Migration: Phase 2 — International & Financial Compliance
-- Created: 2026-02-22
-- Description: Add missing columns to existing financial tables, create tax infrastructure,
--              add e-invoicing fields, financial record locking, multi-currency enhancements
--
-- NOTE: chart_of_accounts, journal_entries, journal_entry_lines, fiscal_periods,
--       exchange_rates, bank_accounts, bank_transactions already exist from prior migrations.
--       This migration only adds missing columns and new tables.

-- ============================================================================
-- 2.1: EXCHANGE RATES ENHANCEMENTS
-- ============================================================================

ALTER TABLE exchange_rates ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE exchange_rates ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_exchange_rates_pair ON exchange_rates(from_currency, to_currency);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_lookup ON exchange_rates(organization_id, from_currency, to_currency, effective_date DESC);

-- Add exchange_rate and base_currency_amount to all monetary tables
-- invoices
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS base_currency_amount DECIMAL(14, 2);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS base_currency CHAR(3);

-- payments
ALTER TABLE payments ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS base_currency_amount DECIMAL(14, 2);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS gateway_id VARCHAR(100);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS gateway_transaction_id VARCHAR(255);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS fee_amount DECIMAL(10, 2);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS net_amount DECIMAL(14, 2);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS reconciled_at TIMESTAMPTZ;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS bank_account_id UUID;

-- expenses
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS base_currency_amount DECIMAL(14, 2);
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS mileage_distance DECIMAL(10, 2);
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS mileage_rate DECIMAL(6, 4);
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS per_diem_type VARCHAR(50);

-- budgets
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS revision_number INTEGER DEFAULT 1;
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS previous_version_id UUID;
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS variance_threshold_percent DECIMAL(5, 2) DEFAULT 10.0;
ALTER TABLE budgets ADD COLUMN IF NOT EXISTS alert_threshold_percent DECIMAL(5, 2) DEFAULT 80.0;

-- deals
ALTER TABLE deals ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE deals ADD COLUMN IF NOT EXISTS base_currency_amount DECIMAL(14, 2);

-- purchase_orders
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS base_currency_amount DECIMAL(14, 2);

-- contracts
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS base_currency_amount DECIMAL(14, 2);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS governing_law VARCHAR(255);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS jurisdiction VARCHAR(255);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS dispute_resolution_method VARCHAR(100);
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS insurance_requirements TEXT;
ALTER TABLE contracts ADD COLUMN IF NOT EXISTS force_majeure_clause BOOLEAN DEFAULT FALSE;

-- talent_bookings
ALTER TABLE talent_bookings ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE talent_bookings ADD COLUMN IF NOT EXISTS withholding_tax_rate DECIMAL(6, 4);
ALTER TABLE talent_bookings ADD COLUMN IF NOT EXISTS withholding_tax_amount DECIMAL(12, 2);
ALTER TABLE talent_bookings ADD COLUMN IF NOT EXISTS tax_form_type VARCHAR(20);
ALTER TABLE talent_bookings ADD COLUMN IF NOT EXISTS tax_form_received BOOLEAN DEFAULT FALSE;
ALTER TABLE talent_bookings ADD COLUMN IF NOT EXISTS royalty_rate DECIMAL(6, 4);
ALTER TABLE talent_bookings ADD COLUMN IF NOT EXISTS merchandise_split DECIMAL(6, 4);

-- campaigns
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS base_currency_amount DECIMAL(14, 2);

-- ============================================================================
-- 2.2: TAX INFRASTRUCTURE
-- ============================================================================

CREATE TABLE IF NOT EXISTS tax_jurisdictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    jurisdiction_type VARCHAR(20) NOT NULL CHECK (jurisdiction_type IN ('country', 'state', 'province', 'city', 'county', 'special')),
    parent_id UUID REFERENCES tax_jurisdictions(id) ON DELETE SET NULL,
    country_code CHAR(2) NOT NULL,
    state_code VARCHAR(10),
    tax_authority_name VARCHAR(255),
    tax_authority_id VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE(organization_id, country_code, state_code, jurisdiction_type)
);

CREATE INDEX IF NOT EXISTS idx_tax_jurisdictions_org ON tax_jurisdictions(organization_id);
CREATE INDEX IF NOT EXISTS idx_tax_jurisdictions_country ON tax_jurisdictions(country_code);
CREATE INDEX IF NOT EXISTS idx_tax_jurisdictions_parent ON tax_jurisdictions(parent_id);

CREATE TABLE IF NOT EXISTS tax_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    jurisdiction_id UUID NOT NULL REFERENCES tax_jurisdictions(id) ON DELETE CASCADE,
    tax_type VARCHAR(50) NOT NULL CHECK (tax_type IN ('sales_tax', 'vat', 'gst', 'hst', 'pst', 'withholding', 'excise', 'service_tax', 'entertainment_tax', 'amusement_tax')),
    rate DECIMAL(8, 5) NOT NULL CHECK (rate >= 0 AND rate <= 100),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    effective_date DATE NOT NULL,
    end_date DATE,
    applies_to VARCHAR(50) DEFAULT 'all' CHECK (applies_to IN ('goods', 'services', 'digital', 'entertainment', 'food_beverage', 'accommodation', 'all')),
    is_compound BOOLEAN DEFAULT FALSE,
    is_inclusive BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tax_rates_jurisdiction ON tax_rates(jurisdiction_id);
CREATE INDEX IF NOT EXISTS idx_tax_rates_type ON tax_rates(tax_type);
CREATE INDEX IF NOT EXISTS idx_tax_rates_effective ON tax_rates(effective_date, end_date);
CREATE INDEX IF NOT EXISTS idx_tax_rates_active ON tax_rates(jurisdiction_id, is_active) WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS tax_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    jurisdiction_id UUID NOT NULL REFERENCES tax_jurisdictions(id) ON DELETE CASCADE,
    registration_number VARCHAR(100) NOT NULL,
    registration_type VARCHAR(50) NOT NULL CHECK (registration_type IN ('vat', 'gst', 'hst', 'sales_tax', 'ein', 'abn', 'gstin', 'utr', 'siret')),
    registered_name VARCHAR(255),
    registered_date DATE NOT NULL,
    expiry_date DATE,
    filing_frequency VARCHAR(20) DEFAULT 'quarterly' CHECK (filing_frequency IN ('monthly', 'quarterly', 'semi_annual', 'annual')),
    next_filing_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    document_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE(organization_id, jurisdiction_id, registration_type)
);

CREATE INDEX IF NOT EXISTS idx_tax_registrations_org ON tax_registrations(organization_id);
CREATE INDEX IF NOT EXISTS idx_tax_registrations_jurisdiction ON tax_registrations(jurisdiction_id);
CREATE INDEX IF NOT EXISTS idx_tax_registrations_type ON tax_registrations(registration_type);

-- Tax exemptions for customers/contacts
CREATE TABLE IF NOT EXISTS tax_exemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES contacts(id) ON DELETE CASCADE,
    jurisdiction_id UUID NOT NULL REFERENCES tax_jurisdictions(id) ON DELETE CASCADE,
    exemption_type VARCHAR(50) NOT NULL,
    exemption_number VARCHAR(100),
    reason TEXT,
    effective_date DATE NOT NULL,
    expiry_date DATE,
    document_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    CHECK (company_id IS NOT NULL OR contact_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_tax_exemptions_org ON tax_exemptions(organization_id);
CREATE INDEX IF NOT EXISTS idx_tax_exemptions_company ON tax_exemptions(company_id);
CREATE INDEX IF NOT EXISTS idx_tax_exemptions_contact ON tax_exemptions(contact_id);

-- RLS for tax tables
ALTER TABLE tax_jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE tax_exemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tax_jurisdictions_org ON tax_jurisdictions FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY tax_rates_org ON tax_rates FOR ALL
    USING (jurisdiction_id IN (SELECT id FROM tax_jurisdictions WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));
CREATE POLICY tax_registrations_org ON tax_registrations FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY tax_exemptions_org ON tax_exemptions FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- ============================================================================
-- 2.3: E-INVOICING FIELDS
-- ============================================================================

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS e_invoice_format VARCHAR(20);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS e_invoice_status VARCHAR(20) DEFAULT 'none';
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS e_invoice_id VARCHAR(255);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS digital_signature TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS tax_jurisdiction_id UUID;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS tax_rate_id UUID;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS po_number VARCHAR(100);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS late_fee_rate DECIMAL(6, 4);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS early_payment_discount_rate DECIMAL(6, 4);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS early_payment_discount_days INTEGER;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS language CHAR(5) DEFAULT 'en';
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS billing_address_id UUID;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS shipping_address_id UUID;

-- Add tax fields to invoice_line_items (each column checked individually)
ALTER TABLE invoice_line_items ADD COLUMN IF NOT EXISTS tax_rate_id UUID REFERENCES tax_rates(id) ON DELETE SET NULL;
ALTER TABLE invoice_line_items ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(12, 2) DEFAULT 0;
ALTER TABLE invoice_line_items ADD COLUMN IF NOT EXISTS tax_inclusive BOOLEAN DEFAULT FALSE;
ALTER TABLE invoice_line_items ADD COLUMN IF NOT EXISTS discount_percent DECIMAL(5, 2);
ALTER TABLE invoice_line_items ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(12, 2);

-- ============================================================================
-- 2.4: CHART OF ACCOUNTS & JOURNAL ENTRIES ENHANCEMENTS
-- (Tables already exist from 00024_gap_implementation_tables.sql)
-- ============================================================================

-- Add missing columns to chart_of_accounts
ALTER TABLE chart_of_accounts ADD COLUMN IF NOT EXISTS currency CHAR(3) DEFAULT 'USD';
ALTER TABLE chart_of_accounts ADD COLUMN IF NOT EXISTS is_bank_account BOOLEAN DEFAULT FALSE;
ALTER TABLE chart_of_accounts ADD COLUMN IF NOT EXISTS bank_account_number VARCHAR(50);
ALTER TABLE chart_of_accounts ADD COLUMN IF NOT EXISTS bank_routing_number VARCHAR(50);
ALTER TABLE chart_of_accounts ADD COLUMN IF NOT EXISTS bank_name VARCHAR(255);
ALTER TABLE chart_of_accounts ADD COLUMN IF NOT EXISTS opening_balance DECIMAL(14, 2) DEFAULT 0;
ALTER TABLE chart_of_accounts ADD COLUMN IF NOT EXISTS current_balance DECIMAL(14, 2) DEFAULT 0;
ALTER TABLE chart_of_accounts ADD COLUMN IF NOT EXISTS is_system BOOLEAN DEFAULT FALSE;
ALTER TABLE chart_of_accounts ADD COLUMN IF NOT EXISTS tax_rate_id UUID;

CREATE INDEX IF NOT EXISTS idx_coa_org ON chart_of_accounts(organization_id);
CREATE INDEX IF NOT EXISTS idx_coa_parent ON chart_of_accounts(parent_account_id);

-- Add missing columns to journal_entries
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS is_reversing BOOLEAN DEFAULT FALSE;
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS fiscal_year INTEGER;
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS fiscal_period INTEGER;
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS voided_at TIMESTAMPTZ;
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS voided_by UUID;
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS void_reason TEXT;
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_journal_entries_org ON journal_entries(organization_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_journal_entries_status ON journal_entries(status);
CREATE INDEX IF NOT EXISTS idx_journal_entries_ref ON journal_entries(reference_type, reference_id);

-- Add missing columns to journal_entry_lines
ALTER TABLE journal_entry_lines ADD COLUMN IF NOT EXISTS debit_amount DECIMAL(14, 2) DEFAULT 0;
ALTER TABLE journal_entry_lines ADD COLUMN IF NOT EXISTS credit_amount DECIMAL(14, 2) DEFAULT 0;
ALTER TABLE journal_entry_lines ADD COLUMN IF NOT EXISTS currency CHAR(3) DEFAULT 'USD';
ALTER TABLE journal_entry_lines ADD COLUMN IF NOT EXISTS exchange_rate DECIMAL(18, 8) DEFAULT 1.0;
ALTER TABLE journal_entry_lines ADD COLUMN IF NOT EXISTS base_debit_amount DECIMAL(14, 2) DEFAULT 0;
ALTER TABLE journal_entry_lines ADD COLUMN IF NOT EXISTS base_credit_amount DECIMAL(14, 2) DEFAULT 0;
ALTER TABLE journal_entry_lines ADD COLUMN IF NOT EXISTS department_id UUID;
ALTER TABLE journal_entry_lines ADD COLUMN IF NOT EXISTS project_id UUID;
ALTER TABLE journal_entry_lines ADD COLUMN IF NOT EXISTS contact_id UUID;

CREATE INDEX IF NOT EXISTS idx_jel_entry ON journal_entry_lines(journal_entry_id);
CREATE INDEX IF NOT EXISTS idx_jel_account ON journal_entry_lines(account_id);

-- Add missing columns to fiscal_periods
ALTER TABLE fiscal_periods ADD COLUMN IF NOT EXISTS is_closed BOOLEAN DEFAULT FALSE;
ALTER TABLE fiscal_periods ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ;
ALTER TABLE fiscal_periods ADD COLUMN IF NOT EXISTS closed_by UUID;

CREATE INDEX IF NOT EXISTS idx_fiscal_periods_org ON fiscal_periods(organization_id);
CREATE INDEX IF NOT EXISTS idx_fiscal_periods_year ON fiscal_periods(organization_id, fiscal_year);

-- RLS for accounting tables (idempotent)
ALTER TABLE chart_of_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entry_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE fiscal_periods ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS coa_org ON chart_of_accounts;
CREATE POLICY coa_org ON chart_of_accounts FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS je_org ON journal_entries;
CREATE POLICY je_org ON journal_entries FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS jel_org ON journal_entry_lines;
CREATE POLICY jel_org ON journal_entry_lines FOR ALL
    USING (journal_entry_id IN (SELECT id FROM journal_entries WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));
DROP POLICY IF EXISTS fp_org ON fiscal_periods;
CREATE POLICY fp_org ON fiscal_periods FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- Trigger: prevent modification of posted journal entries
CREATE OR REPLACE FUNCTION prevent_posted_je_modification()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status = 'posted' AND NEW.status NOT IN ('reversed', 'void') THEN
        RAISE EXCEPTION 'Cannot modify a posted journal entry. Reverse it instead.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_posted_je ON journal_entries;
CREATE TRIGGER trg_prevent_posted_je
    BEFORE UPDATE ON journal_entries
    FOR EACH ROW EXECUTE FUNCTION prevent_posted_je_modification();

-- ============================================================================
-- 2.5: FINANCIAL RECORD LOCKING
-- ============================================================================

-- Add is_locked to financial tables
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'invoices' AND column_name = 'is_locked') THEN
        ALTER TABLE invoices ADD COLUMN is_locked BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payments' AND column_name = 'is_locked') THEN
        ALTER TABLE payments ADD COLUMN is_locked BOOLEAN DEFAULT TRUE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'payroll_runs' AND column_name = 'is_locked') THEN
        ALTER TABLE payroll_runs ADD COLUMN is_locked BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

-- Trigger: lock invoices when sent/paid
CREATE OR REPLACE FUNCTION auto_lock_invoice()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status IN ('sent', 'paid', 'partially_paid') AND OLD.status NOT IN ('sent', 'paid', 'partially_paid') THEN
        NEW.is_locked := TRUE;
    END IF;
    IF OLD.is_locked = TRUE AND NEW.is_locked = TRUE THEN
        IF NEW.status != OLD.status OR NEW.total_amount != OLD.total_amount THEN
            IF NEW.status NOT IN ('void', 'cancelled', 'credited') THEN
                RAISE EXCEPTION 'Cannot modify locked invoice. Create a credit note instead.';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_auto_lock_invoice ON invoices;
CREATE TRIGGER trg_auto_lock_invoice
    BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION auto_lock_invoice();

-- Trigger: lock payroll when paid
CREATE OR REPLACE FUNCTION auto_lock_payroll()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'paid' AND OLD.status != 'paid' THEN
        NEW.is_locked := TRUE;
    END IF;
    IF OLD.is_locked = TRUE AND NEW.is_locked = TRUE THEN
        RAISE EXCEPTION 'Cannot modify a paid payroll run. Create an adjustment run instead.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_auto_lock_payroll ON payroll_runs;
CREATE TRIGGER trg_auto_lock_payroll
    BEFORE UPDATE ON payroll_runs
    FOR EACH ROW EXECUTE FUNCTION auto_lock_payroll();

-- ============================================================================
-- ORGANIZATION LOCALE FIELDS
-- ============================================================================

ALTER TABLE organizations ADD COLUMN IF NOT EXISTS base_currency CHAR(3) DEFAULT 'USD';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS fiscal_year_start_month INTEGER DEFAULT 1;
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS default_timezone VARCHAR(50) DEFAULT 'America/New_York';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS default_language VARCHAR(10) DEFAULT 'en';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS country_code CHAR(2) DEFAULT 'US';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS date_format VARCHAR(20) DEFAULT 'MM/DD/YYYY';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS number_format VARCHAR(20) DEFAULT '1,234.56';
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS tax_id_type VARCHAR(50);
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS tax_id VARCHAR(100);

-- Triggers for updated_at on new tables
DROP TRIGGER IF EXISTS update_exchange_rates_updated_at ON exchange_rates;
CREATE TRIGGER update_exchange_rates_updated_at BEFORE UPDATE ON exchange_rates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_journal_entries_updated_at ON journal_entries;
CREATE TRIGGER update_journal_entries_updated_at BEFORE UPDATE ON journal_entries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tax_jurisdictions_updated_at ON tax_jurisdictions;
CREATE TRIGGER update_tax_jurisdictions_updated_at BEFORE UPDATE ON tax_jurisdictions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tax_rates_updated_at ON tax_rates;
CREATE TRIGGER update_tax_rates_updated_at BEFORE UPDATE ON tax_rates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tax_registrations_updated_at ON tax_registrations;
CREATE TRIGGER update_tax_registrations_updated_at BEFORE UPDATE ON tax_registrations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tax_exemptions_updated_at ON tax_exemptions;
CREATE TRIGGER update_tax_exemptions_updated_at BEFORE UPDATE ON tax_exemptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_chart_of_accounts_updated_at ON chart_of_accounts;
CREATE TRIGGER update_chart_of_accounts_updated_at BEFORE UPDATE ON chart_of_accounts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
