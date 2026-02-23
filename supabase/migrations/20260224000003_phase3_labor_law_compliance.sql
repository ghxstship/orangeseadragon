-- Migration: Phase 3B — Labor Law Compliance
-- Created: 2026-02-22
-- Description: Employee profile compliance fields, shift labor law fields,
--              contractor compliance, position pay transparency

-- ============================================================================
-- EMPLOYEE PROFILES: COMPLIANCE FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'employee_profiles' AND column_name = 'date_of_birth') THEN
    ALTER TABLE employee_profiles ADD COLUMN date_of_birth DATE;
    ALTER TABLE employee_profiles ADD COLUMN gender VARCHAR(20);
    ALTER TABLE employee_profiles ADD COLUMN ethnicity VARCHAR(50);
    ALTER TABLE employee_profiles ADD COLUMN disability_status VARCHAR(50);
    ALTER TABLE employee_profiles ADD COLUMN veteran_status VARCHAR(50);
    ALTER TABLE employee_profiles ADD COLUMN citizenship VARCHAR(100);
    ALTER TABLE employee_profiles ADD COLUMN work_authorization_type VARCHAR(50);
    ALTER TABLE employee_profiles ADD COLUMN work_authorization_expiry DATE;
    ALTER TABLE employee_profiles ADD COLUMN i9_verified_at TIMESTAMPTZ;
    ALTER TABLE employee_profiles ADD COLUMN tax_filing_status VARCHAR(50);
    ALTER TABLE employee_profiles ADD COLUMN tax_withholding_allowances INTEGER DEFAULT 0;
    ALTER TABLE employee_profiles ADD COLUMN direct_deposit_accounts JSONB DEFAULT '[]';
    ALTER TABLE employee_profiles ADD COLUMN union_membership VARCHAR(255);
    ALTER TABLE employee_profiles ADD COLUMN collective_bargaining_unit VARCHAR(255);
    ALTER TABLE employee_profiles ADD COLUMN flsa_status VARCHAR(20) CHECK (flsa_status IN ('exempt', 'non_exempt'));
    ALTER TABLE employee_profiles ADD COLUMN aca_status VARCHAR(20) CHECK (aca_status IN ('full_time', 'part_time', 'variable'));
    ALTER TABLE employee_profiles ADD COLUMN probation_end_date DATE;
    ALTER TABLE employee_profiles ADD COLUMN notice_period_days INTEGER;
    ALTER TABLE employee_profiles ADD COLUMN non_compete_end_date DATE;
END IF; END $$;

-- ============================================================================
-- SHIFTS: LABOR LAW COMPLIANCE FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shifts' AND column_name = 'shift_type') THEN
    ALTER TABLE shifts ADD COLUMN shift_type VARCHAR(50) DEFAULT 'regular' CHECK (shift_type IN ('regular', 'overtime', 'holiday', 'on_call', 'training', 'split'));
    ALTER TABLE shifts ADD COLUMN shift_differential_rate DECIMAL(6, 4);
    ALTER TABLE shifts ADD COLUMN minimum_rest_hours_after DECIMAL(4, 1);
    ALTER TABLE shifts ADD COLUMN split_shift_premium DECIMAL(10, 2);
    ALTER TABLE shifts ADD COLUMN meal_break_required BOOLEAN DEFAULT TRUE;
    ALTER TABLE shifts ADD COLUMN meal_break_duration_minutes INTEGER DEFAULT 30;
    ALTER TABLE shifts ADD COLUMN meal_break_taken_at TIMESTAMPTZ;
    ALTER TABLE shifts ADD COLUMN rest_break_count INTEGER DEFAULT 0;
    ALTER TABLE shifts ADD COLUMN meal_break_waived BOOLEAN DEFAULT FALSE;
    ALTER TABLE shifts ADD COLUMN meal_break_violation BOOLEAN DEFAULT FALSE;
    ALTER TABLE shifts ADD COLUMN rest_break_violation BOOLEAN DEFAULT FALSE;
END IF; END $$;

-- ============================================================================
-- CONTRACTORS: COMPLIANCE FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'contractors' AND column_name = 'w9_on_file') THEN
    ALTER TABLE contractors ADD COLUMN w9_on_file BOOLEAN DEFAULT FALSE;
    ALTER TABLE contractors ADD COLUMN w9_received_date DATE;
    ALTER TABLE contractors ADD COLUMN threshold_1099_amount DECIMAL(12, 2) DEFAULT 600;
    ALTER TABLE contractors ADD COLUMN ytd_payments DECIMAL(14, 2) DEFAULT 0;
    ALTER TABLE contractors ADD COLUMN insurance_certificate_url TEXT;
    ALTER TABLE contractors ADD COLUMN insurance_expiry_date DATE;
    ALTER TABLE contractors ADD COLUMN contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL;
    ALTER TABLE contractors ADD COLUMN ir35_status VARCHAR(20);
    ALTER TABLE contractors ADD COLUMN ir35_determination_date DATE;
    ALTER TABLE contractors ADD COLUMN address_id UUID REFERENCES addresses(id) ON DELETE SET NULL;
END IF; END $$;

-- ============================================================================
-- POSITIONS: PAY TRANSPARENCY
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'positions' AND column_name = 'salary_range_min') THEN
    ALTER TABLE positions ADD COLUMN salary_range_min DECIMAL(12, 2);
    ALTER TABLE positions ADD COLUMN salary_range_max DECIMAL(12, 2);
    ALTER TABLE positions ADD COLUMN salary_currency CHAR(3) DEFAULT 'USD';
    ALTER TABLE positions ADD COLUMN flsa_classification VARCHAR(20);
    ALTER TABLE positions ADD COLUMN job_family VARCHAR(100);
    ALTER TABLE positions ADD COLUMN job_level VARCHAR(50);
    ALTER TABLE positions ADD COLUMN eeo_category VARCHAR(50);
END IF; END $$;

-- ============================================================================
-- TIMESHEETS: COMPLIANCE FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'timesheets' AND column_name = 'pay_period_type') THEN
    ALTER TABLE timesheets ADD COLUMN pay_period_type VARCHAR(20) CHECK (pay_period_type IN ('weekly', 'biweekly', 'semi_monthly', 'monthly'));
    ALTER TABLE timesheets ADD COLUMN overtime_calculation_method VARCHAR(20) DEFAULT 'weekly' CHECK (overtime_calculation_method IN ('weekly', 'daily', 'consecutive_days'));
    ALTER TABLE timesheets ADD COLUMN meal_break_violations_count INTEGER DEFAULT 0;
    ALTER TABLE timesheets ADD COLUMN rest_break_violations_count INTEGER DEFAULT 0;
END IF; END $$;

-- ============================================================================
-- PERFORMANCE REVIEWS: CALIBRATION FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'performance_reviews' AND column_name = 'calibration_group_id') THEN
    ALTER TABLE performance_reviews ADD COLUMN calibration_group_id UUID;
    ALTER TABLE performance_reviews ADD COLUMN final_rating_after_calibration DECIMAL(3, 1);
    ALTER TABLE performance_reviews ADD COLUMN pip_required BOOLEAN DEFAULT FALSE;
    ALTER TABLE performance_reviews ADD COLUMN pip_start_date DATE;
    ALTER TABLE performance_reviews ADD COLUMN pip_end_date DATE;
    ALTER TABLE performance_reviews ADD COLUMN compensation_recommendation TEXT;
END IF; END $$;

-- ============================================================================
-- INCIDENT REPORTS: REGULATORY NOTIFICATION FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'incident_reports' AND column_name = 'regulatory_notification_required') THEN
    ALTER TABLE incident_reports ADD COLUMN regulatory_notification_required BOOLEAN DEFAULT FALSE;
    ALTER TABLE incident_reports ADD COLUMN notification_deadline TIMESTAMPTZ;
    ALTER TABLE incident_reports ADD COLUMN notification_sent_at TIMESTAMPTZ;
    ALTER TABLE incident_reports ADD COLUMN notification_authority VARCHAR(255);
    ALTER TABLE incident_reports ADD COLUMN data_subjects_affected_count INTEGER;
    ALTER TABLE incident_reports ADD COLUMN location_id UUID REFERENCES locations(id) ON DELETE SET NULL;
END IF; END $$;
