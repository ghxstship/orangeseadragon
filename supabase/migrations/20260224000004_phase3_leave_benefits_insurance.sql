-- Migration: Phase 3C — Leave Management, Benefits, Insurance & Permits
-- Created: 2026-02-22
-- Description: Leave policies/balances/accruals, benefit plans, compensation history,
--              insurance policies, event permits

-- ============================================================================
-- LEAVE MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS leave_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    leave_type VARCHAR(50) NOT NULL CHECK (leave_type IN (
        'annual', 'sick', 'personal', 'bereavement', 'jury_duty',
        'military', 'maternity', 'paternity', 'parental', 'fmla',
        'sabbatical', 'unpaid', 'compensatory', 'study', 'religious'
    )),
    description TEXT,
    accrual_type VARCHAR(20) DEFAULT 'annual' CHECK (accrual_type IN ('annual', 'monthly', 'per_pay_period', 'hourly', 'none')),
    accrual_rate DECIMAL(8, 4),
    accrual_max DECIMAL(8, 2),
    carry_over_allowed BOOLEAN DEFAULT FALSE,
    carry_over_max DECIMAL(8, 2),
    carry_over_expiry_months INTEGER,
    waiting_period_days INTEGER DEFAULT 0,
    requires_approval BOOLEAN DEFAULT TRUE,
    min_notice_days INTEGER DEFAULT 0,
    max_consecutive_days INTEGER,
    applies_to_departments UUID[],
    applies_to_positions UUID[],
    applies_to_employment_types TEXT[],
    country_code CHAR(2),
    state_code VARCHAR(10),
    is_paid BOOLEAN DEFAULT TRUE,
    pay_rate_percent DECIMAL(5, 2) DEFAULT 100.00,
    is_active BOOLEAN DEFAULT TRUE,
    effective_date DATE NOT NULL,
    end_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_leave_policies_org ON leave_policies(organization_id);
CREATE INDEX IF NOT EXISTS idx_leave_policies_type ON leave_policies(leave_type);
CREATE INDEX IF NOT EXISTS idx_leave_policies_active ON leave_policies(organization_id, is_active) WHERE is_active = TRUE;

-- leave_balances already exists from 00024_gap_implementation_tables.sql
-- Add missing columns to existing table
ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS organization_id UUID;
ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS leave_policy_id UUID;
ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS fiscal_year INTEGER;
ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS accrued_days DECIMAL(8, 2) DEFAULT 0;
ALTER TABLE leave_balances ADD COLUMN IF NOT EXISTS last_accrual_date DATE;

CREATE INDEX IF NOT EXISTS idx_leave_balances_user ON leave_balances(staff_member_id);
CREATE INDEX IF NOT EXISTS idx_leave_balances_year_type ON leave_balances(staff_member_id, leave_type_id, year);

CREATE TABLE IF NOT EXISTS leave_accruals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    leave_balance_id UUID NOT NULL REFERENCES leave_balances(id) ON DELETE CASCADE,
    accrual_date DATE NOT NULL,
    accrual_type VARCHAR(20) NOT NULL CHECK (accrual_type IN ('scheduled', 'manual', 'carry_over', 'adjustment', 'forfeiture')),
    days DECIMAL(8, 2) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_leave_accruals_balance ON leave_accruals(leave_balance_id);
CREATE INDEX IF NOT EXISTS idx_leave_accruals_date ON leave_accruals(accrual_date);

-- ============================================================================
-- BENEFITS & COMPENSATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS benefit_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    plan_type VARCHAR(50) NOT NULL CHECK (plan_type IN (
        'health_insurance', 'dental_insurance', 'vision_insurance',
        'life_insurance', 'disability_short_term', 'disability_long_term',
        'retirement_401k', 'retirement_pension', 'retirement_rrsp',
        'hsa', 'fsa', 'commuter', 'tuition_reimbursement',
        'wellness', 'employee_assistance', 'stock_options', 'espp',
        'supplemental_insurance', 'legal', 'pet_insurance'
    )),
    provider_name VARCHAR(255),
    provider_contact VARCHAR(255),
    group_number VARCHAR(100),
    plan_number VARCHAR(100),
    description TEXT,
    coverage_details JSONB DEFAULT '{}',
    employer_contribution_type VARCHAR(20) CHECK (employer_contribution_type IN ('fixed', 'percentage', 'match')),
    employer_contribution_amount DECIMAL(12, 2),
    employer_match_percent DECIMAL(5, 2),
    employer_match_max DECIMAL(12, 2),
    employee_contribution_min DECIMAL(12, 2),
    employee_contribution_max DECIMAL(12, 2),
    vesting_schedule JSONB,
    waiting_period_days INTEGER DEFAULT 0,
    enrollment_start DATE,
    enrollment_end DATE,
    plan_year_start DATE,
    plan_year_end DATE,
    is_active BOOLEAN DEFAULT TRUE,
    currency CHAR(3) DEFAULT 'USD',
    country_code CHAR(2) DEFAULT 'US',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_benefit_plans_org ON benefit_plans(organization_id);
CREATE INDEX IF NOT EXISTS idx_benefit_plans_type ON benefit_plans(plan_type);
CREATE INDEX IF NOT EXISTS idx_benefit_plans_active ON benefit_plans(organization_id, is_active) WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS employee_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    benefit_plan_id UUID NOT NULL REFERENCES benefit_plans(id) ON DELETE CASCADE,
    enrollment_date DATE NOT NULL,
    effective_date DATE NOT NULL,
    termination_date DATE,
    coverage_level VARCHAR(50) CHECK (coverage_level IN ('employee_only', 'employee_spouse', 'employee_children', 'family')),
    employee_contribution DECIMAL(12, 2) DEFAULT 0,
    employer_contribution DECIMAL(12, 2) DEFAULT 0,
    contribution_frequency VARCHAR(20) DEFAULT 'per_pay_period',
    dependents JSONB DEFAULT '[]',
    beneficiaries JSONB DEFAULT '[]',
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('pending', 'active', 'on_leave', 'cobra', 'terminated')),
    cobra_start_date DATE,
    cobra_end_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, benefit_plan_id, effective_date)
);

CREATE INDEX IF NOT EXISTS idx_employee_benefits_org ON employee_benefits(organization_id);
CREATE INDEX IF NOT EXISTS idx_employee_benefits_user ON employee_benefits(user_id);
CREATE INDEX IF NOT EXISTS idx_employee_benefits_plan ON employee_benefits(benefit_plan_id);
CREATE INDEX IF NOT EXISTS idx_employee_benefits_status ON employee_benefits(status);

CREATE TABLE IF NOT EXISTS compensation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    effective_date DATE NOT NULL,
    compensation_type VARCHAR(50) NOT NULL CHECK (compensation_type IN (
        'base_salary', 'hourly_rate', 'bonus', 'commission',
        'stock_grant', 'stock_vest', 'signing_bonus', 'relocation',
        'retention_bonus', 'merit_increase', 'promotion', 'adjustment',
        'cost_of_living', 'market_adjustment'
    )),
    amount DECIMAL(14, 2) NOT NULL,
    currency CHAR(3) DEFAULT 'USD',
    frequency VARCHAR(20) CHECK (frequency IN ('annual', 'monthly', 'hourly', 'one_time')),
    previous_amount DECIMAL(14, 2),
    change_percent DECIMAL(6, 2),
    reason TEXT,
    performance_review_id UUID REFERENCES performance_reviews(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    is_current BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_comp_history_org ON compensation_history(organization_id);
CREATE INDEX IF NOT EXISTS idx_comp_history_user ON compensation_history(user_id);
CREATE INDEX IF NOT EXISTS idx_comp_history_date ON compensation_history(effective_date);
CREATE INDEX IF NOT EXISTS idx_comp_history_current ON compensation_history(user_id, is_current) WHERE is_current = TRUE;

-- ============================================================================
-- INSURANCE POLICIES
-- ============================================================================

CREATE TABLE IF NOT EXISTS insurance_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    policy_number VARCHAR(100) NOT NULL,
    policy_type VARCHAR(50) NOT NULL CHECK (policy_type IN (
        'general_liability', 'professional_liability', 'workers_compensation',
        'property', 'equipment', 'event_liability', 'event_cancellation',
        'cyber_liability', 'directors_officers', 'employment_practices',
        'commercial_auto', 'umbrella', 'key_person', 'business_interruption'
    )),
    provider_name VARCHAR(255) NOT NULL,
    provider_contact VARCHAR(255),
    provider_phone VARCHAR(50),
    provider_email VARCHAR(255),
    coverage_amount DECIMAL(14, 2) NOT NULL,
    deductible_amount DECIMAL(14, 2),
    premium_amount DECIMAL(14, 2),
    premium_frequency VARCHAR(20) CHECK (premium_frequency IN ('monthly', 'quarterly', 'semi_annual', 'annual')),
    currency CHAR(3) DEFAULT 'USD',
    effective_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    renewal_date DATE,
    auto_renew BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('pending', 'active', 'expired', 'cancelled', 'lapsed')),
    coverage_details JSONB DEFAULT '{}',
    exclusions TEXT,
    document_url TEXT,
    certificate_url TEXT,
    notes TEXT,
    event_id UUID REFERENCES events(id) ON DELETE SET NULL,
    venue_id UUID REFERENCES venues(id) ON DELETE SET NULL,
    asset_id UUID REFERENCES assets(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_insurance_policies_org ON insurance_policies(organization_id);
CREATE INDEX IF NOT EXISTS idx_insurance_policies_type ON insurance_policies(policy_type);
CREATE INDEX IF NOT EXISTS idx_insurance_policies_status ON insurance_policies(status);
CREATE INDEX IF NOT EXISTS idx_insurance_policies_expiry ON insurance_policies(expiry_date);
CREATE INDEX IF NOT EXISTS idx_insurance_policies_event ON insurance_policies(event_id) WHERE event_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_insurance_policies_venue ON insurance_policies(venue_id) WHERE venue_id IS NOT NULL;

-- ============================================================================
-- EVENT PERMITS
-- ============================================================================

CREATE TABLE IF NOT EXISTS event_permits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    venue_id UUID REFERENCES venues(id) ON DELETE SET NULL,
    permit_type VARCHAR(50) NOT NULL CHECK (permit_type IN (
        'event', 'noise', 'liquor', 'food_service', 'fire_safety',
        'road_closure', 'parking', 'building', 'health', 'entertainment',
        'pyrotechnics', 'temporary_structure', 'signage', 'amplified_sound',
        'special_effects', 'drone', 'filming'
    )),
    permit_number VARCHAR(100),
    issuing_authority VARCHAR(255) NOT NULL,
    jurisdiction VARCHAR(255),
    description TEXT,
    application_date DATE,
    issued_date DATE,
    effective_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'approved', 'denied', 'expired', 'revoked')),
    conditions TEXT,
    fee_amount DECIMAL(10, 2),
    fee_paid BOOLEAN DEFAULT FALSE,
    fee_paid_date DATE,
    document_url TEXT,
    contact_name VARCHAR(255),
    contact_phone VARCHAR(50),
    contact_email VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_event_permits_org ON event_permits(organization_id);
CREATE INDEX IF NOT EXISTS idx_event_permits_event ON event_permits(event_id);
CREATE INDEX IF NOT EXISTS idx_event_permits_venue ON event_permits(venue_id);
CREATE INDEX IF NOT EXISTS idx_event_permits_type ON event_permits(permit_type);
CREATE INDEX IF NOT EXISTS idx_event_permits_status ON event_permits(status);
CREATE INDEX IF NOT EXISTS idx_event_permits_expiry ON event_permits(expiry_date);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

ALTER TABLE leave_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_accruals ENABLE ROW LEVEL SECURITY;
ALTER TABLE benefit_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_benefits ENABLE ROW LEVEL SECURITY;
ALTER TABLE compensation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE insurance_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_permits ENABLE ROW LEVEL SECURITY;

CREATE POLICY leave_policies_org ON leave_policies FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY leave_balances_org ON leave_balances FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY leave_accruals_org ON leave_accruals FOR ALL
    USING (leave_balance_id IN (SELECT id FROM leave_balances WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));
CREATE POLICY benefit_plans_org ON benefit_plans FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY employee_benefits_org ON employee_benefits FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY comp_history_org ON compensation_history FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY insurance_policies_org ON insurance_policies FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY event_permits_org ON event_permits FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================

DROP TRIGGER IF EXISTS update_leave_policies_updated_at ON leave_policies;
CREATE TRIGGER update_leave_policies_updated_at BEFORE UPDATE ON leave_policies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_leave_balances_updated_at ON leave_balances;
CREATE TRIGGER update_leave_balances_updated_at BEFORE UPDATE ON leave_balances FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_benefit_plans_updated_at ON benefit_plans;
CREATE TRIGGER update_benefit_plans_updated_at BEFORE UPDATE ON benefit_plans FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_employee_benefits_updated_at ON employee_benefits;
CREATE TRIGGER update_employee_benefits_updated_at BEFORE UPDATE ON employee_benefits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_insurance_policies_updated_at ON insurance_policies;
CREATE TRIGGER update_insurance_policies_updated_at BEFORE UPDATE ON insurance_policies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_event_permits_updated_at ON event_permits;
CREATE TRIGGER update_event_permits_updated_at BEFORE UPDATE ON event_permits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
