-- Migration: Phase 6C — Field-Level Additions Across All Verticals
-- Created: 2026-02-22
-- Description: Add missing fields to events, venues, assets, compliance,
--              ticket types/orders, created_by audit columns

-- ============================================================================
-- EVENTS: FORMAT, INTERNATIONAL, COMPLIANCE
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'events' AND column_name = 'event_format') THEN
    ALTER TABLE events ADD COLUMN event_format VARCHAR(20) DEFAULT 'in_person' CHECK (event_format IN ('in_person', 'virtual', 'hybrid'));
    ALTER TABLE events ADD COLUMN streaming_url TEXT;
    ALTER TABLE events ADD COLUMN streaming_platform VARCHAR(100);
    ALTER TABLE events ADD COLUMN registration_url TEXT;
    ALTER TABLE events ADD COLUMN age_restriction VARCHAR(20);
    ALTER TABLE events ADD COLUMN dress_code VARCHAR(100);
    ALTER TABLE events ADD COLUMN accessibility_info TEXT;
    ALTER TABLE events ADD COLUMN weather_contingency_plan TEXT;
    ALTER TABLE events ADD COLUMN primary_language VARCHAR(10) DEFAULT 'en';
    ALTER TABLE events ADD COLUMN supported_languages TEXT[];
    ALTER TABLE events ADD COLUMN country_code CHAR(2);
    ALTER TABLE events ADD COLUMN region_code VARCHAR(10);
    ALTER TABLE events ADD COLUMN insurance_policy_id UUID REFERENCES insurance_policies(id) ON DELETE SET NULL;
END IF; END $$;

-- ============================================================================
-- VENUES: COMPLIANCE & ACCESSIBILITY
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'venues' AND column_name = 'accessibility_rating') THEN
    ALTER TABLE venues ADD COLUMN accessibility_rating INTEGER CHECK (accessibility_rating BETWEEN 1 AND 5);
    ALTER TABLE venues ADD COLUMN ada_compliant BOOLEAN;
    ALTER TABLE venues ADD COLUMN fire_capacity INTEGER;
    ALTER TABLE venues ADD COLUMN liquor_license VARCHAR(100);
    ALTER TABLE venues ADD COLUMN liquor_license_expiry DATE;
    ALTER TABLE venues ADD COLUMN noise_ordinance_curfew TIME;
    ALTER TABLE venues ADD COLUMN insurance_required BOOLEAN DEFAULT FALSE;
    ALTER TABLE venues ADD COLUMN union_venue BOOLEAN DEFAULT FALSE;
    ALTER TABLE venues ADD COLUMN union_jurisdiction VARCHAR(255);
    ALTER TABLE venues ADD COLUMN parking_capacity INTEGER;
    ALTER TABLE venues ADD COLUMN loading_dock BOOLEAN DEFAULT FALSE;
    ALTER TABLE venues ADD COLUMN wifi_available BOOLEAN DEFAULT TRUE;
    ALTER TABLE venues ADD COLUMN wifi_bandwidth VARCHAR(50);
END IF; END $$;

-- ============================================================================
-- ASSETS: ITAM FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'assets' AND column_name = 'insurance_value') THEN
    ALTER TABLE assets ADD COLUMN insurance_value DECIMAL(14, 2);
    ALTER TABLE assets ADD COLUMN replacement_cost DECIMAL(14, 2);
    ALTER TABLE assets ADD COLUMN last_audit_date DATE;
    ALTER TABLE assets ADD COLUMN next_audit_date DATE;
    ALTER TABLE assets ADD COLUMN power_requirements VARCHAR(100);
    ALTER TABLE assets ADD COLUMN weight_lbs DECIMAL(10, 2);
    ALTER TABLE assets ADD COLUMN dimensions_json JSONB;
    ALTER TABLE assets ADD COLUMN firmware_version VARCHAR(50);
    ALTER TABLE assets ADD COLUMN ip_address INET;
    ALTER TABLE assets ADD COLUMN mac_address VARCHAR(17);
    ALTER TABLE assets ADD COLUMN insurance_policy_id UUID REFERENCES insurance_policies(id) ON DELETE SET NULL;
END IF; END $$;

-- ============================================================================
-- INVENTORY: WMS FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'inventory_items' AND column_name = 'lot_number') THEN
    ALTER TABLE inventory_items ADD COLUMN lot_number VARCHAR(100);
    ALTER TABLE inventory_items ADD COLUMN expiry_date DATE;
    ALTER TABLE inventory_items ADD COLUMN hazmat_class VARCHAR(20);
    ALTER TABLE inventory_items ADD COLUMN storage_requirements TEXT;
    ALTER TABLE inventory_items ADD COLUMN minimum_order_quantity INTEGER DEFAULT 1;
    ALTER TABLE inventory_items ADD COLUMN lead_time_days INTEGER;
    ALTER TABLE inventory_items ADD COLUMN preferred_vendor_id UUID REFERENCES companies(id) ON DELETE SET NULL;
END IF; END $$;

-- ============================================================================
-- ASSET MAINTENANCE: CMMS FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'asset_maintenance' AND column_name = 'downtime_hours') THEN
    ALTER TABLE asset_maintenance ADD COLUMN downtime_hours DECIMAL(8, 2);
    ALTER TABLE asset_maintenance ADD COLUMN mtbf_hours DECIMAL(10, 2);
    ALTER TABLE asset_maintenance ADD COLUMN warranty_claim_id VARCHAR(100);
    ALTER TABLE asset_maintenance ADD COLUMN labor_hours DECIMAL(8, 2);
    ALTER TABLE asset_maintenance ADD COLUMN labor_cost DECIMAL(10, 2);
END IF; END $$;

-- ============================================================================
-- TICKET TYPES: PRICING & ACCESSIBILITY
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ticket_types' AND column_name = 'tax_rate') THEN
    ALTER TABLE ticket_types ADD COLUMN tax_rate DECIMAL(6, 4);
    ALTER TABLE ticket_types ADD COLUMN tax_inclusive BOOLEAN DEFAULT FALSE;
    ALTER TABLE ticket_types ADD COLUMN early_bird_price DECIMAL(10, 2);
    ALTER TABLE ticket_types ADD COLUMN early_bird_end TIMESTAMPTZ;
    ALTER TABLE ticket_types ADD COLUMN group_discount_threshold INTEGER;
    ALTER TABLE ticket_types ADD COLUMN group_discount_percent DECIMAL(5, 2);
    ALTER TABLE ticket_types ADD COLUMN accessibility_type VARCHAR(50);
    ALTER TABLE ticket_types ADD COLUMN age_restriction VARCHAR(20);
    ALTER TABLE ticket_types ADD COLUMN tax_rate_id UUID REFERENCES tax_rates(id) ON DELETE SET NULL;
END IF; END $$;

-- ============================================================================
-- TICKET ORDERS: FRAUD PREVENTION & ATTRIBUTION
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ticket_orders' AND column_name = 'billing_address_id') THEN
    ALTER TABLE ticket_orders ADD COLUMN billing_address_id UUID REFERENCES addresses(id) ON DELETE SET NULL;
    ALTER TABLE ticket_orders ADD COLUMN ip_address INET;
    ALTER TABLE ticket_orders ADD COLUMN user_agent TEXT;
    ALTER TABLE ticket_orders ADD COLUMN promo_code VARCHAR(50);
    ALTER TABLE ticket_orders ADD COLUMN affiliate_id UUID;
    ALTER TABLE ticket_orders ADD COLUMN stripe_payment_intent_id VARCHAR(255);
    ALTER TABLE ticket_orders ADD COLUMN payment_id UUID REFERENCES payments(id) ON DELETE SET NULL;
END IF; END $$;

-- ============================================================================
-- COMPLIANCE: GRC FIELDS
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'compliance_policies' AND column_name = 'regulation_reference') THEN
    ALTER TABLE compliance_policies ADD COLUMN regulation_reference VARCHAR(255);
    ALTER TABLE compliance_policies ADD COLUMN jurisdiction VARCHAR(255);
    ALTER TABLE compliance_policies ADD COLUMN applicable_regions TEXT[];
    ALTER TABLE compliance_policies ADD COLUMN penalty_for_non_compliance TEXT;
    ALTER TABLE compliance_policies ADD COLUMN last_audit_date DATE;
    ALTER TABLE compliance_policies ADD COLUMN next_audit_date DATE;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'risk_items' AND column_name = 'financial_impact_estimate') THEN
    ALTER TABLE risk_items ADD COLUMN financial_impact_estimate DECIMAL(14, 2);
    ALTER TABLE risk_items ADD COLUMN reputational_impact VARCHAR(20) CHECK (reputational_impact IN ('none', 'low', 'medium', 'high', 'critical'));
    ALTER TABLE risk_items ADD COLUMN operational_impact VARCHAR(20) CHECK (operational_impact IN ('none', 'low', 'medium', 'high', 'critical'));
    ALTER TABLE risk_items ADD COLUMN insurance_coverage_applicable BOOLEAN DEFAULT FALSE;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'audit_findings' AND column_name = 'regulatory_reference') THEN
    ALTER TABLE audit_findings ADD COLUMN regulatory_reference VARCHAR(255);
    ALTER TABLE audit_findings ADD COLUMN repeat_finding BOOLEAN DEFAULT FALSE;
    ALTER TABLE audit_findings ADD COLUMN original_finding_id UUID REFERENCES audit_findings(id) ON DELETE SET NULL;
    ALTER TABLE audit_findings ADD COLUMN corrective_action_plan TEXT;
    ALTER TABLE audit_findings ADD COLUMN verification_method VARCHAR(100);
END IF; END $$;

-- ============================================================================
-- CREATED_BY AUDIT COLUMNS ON CONTENT TABLES
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'budget_line_items' AND column_name = 'created_by') THEN
    ALTER TABLE budget_line_items ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'invoice_line_items' AND column_name = 'created_by') THEN
    ALTER TABLE invoice_line_items ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'purchase_order_items' AND column_name = 'created_by') THEN
    ALTER TABLE purchase_order_items ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'purchase_requisition_items' AND column_name = 'created_by') THEN
    ALTER TABLE purchase_requisition_items ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'crew_call_positions' AND column_name = 'created_by') THEN
    ALTER TABLE crew_call_positions ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'runsheet_items' AND column_name = 'created_by') THEN
    ALTER TABLE runsheet_items ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cues' AND column_name = 'created_by') THEN
    ALTER TABLE cues ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rider_items' AND column_name = 'created_by') THEN
    ALTER TABLE rider_items ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'setlist_items' AND column_name = 'created_by') THEN
    ALTER TABLE setlist_items ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'form_fields' AND column_name = 'created_by') THEN
    ALTER TABLE form_fields ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'checklist_items' AND column_name = 'created_by') THEN
    ALTER TABLE checklist_items ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deal_products' AND column_name = 'created_by') THEN
    ALTER TABLE deal_products ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

-- ============================================================================
-- CASCADE POLICY FIXES: Financial records should RESTRICT, not CASCADE
-- ============================================================================

-- expenses.user_id: change from CASCADE to SET NULL (financial records survive user deletion)
DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.referential_constraints rc
        JOIN information_schema.key_column_usage kcu ON rc.constraint_name = kcu.constraint_name
        WHERE kcu.table_name = 'expenses' AND kcu.column_name = 'user_id'
        AND rc.delete_rule = 'CASCADE'
    ) THEN
        ALTER TABLE expenses DROP CONSTRAINT IF EXISTS expenses_user_id_fkey;
        ALTER TABLE expenses ADD CONSTRAINT expenses_user_id_fkey
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
END $$;

-- activities: change CASCADE to SET NULL for company/contact/deal deletion
DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.referential_constraints rc
        JOIN information_schema.key_column_usage kcu ON rc.constraint_name = kcu.constraint_name
        WHERE kcu.table_name = 'activities' AND kcu.column_name = 'company_id'
        AND rc.delete_rule = 'CASCADE'
    ) THEN
        ALTER TABLE activities DROP CONSTRAINT IF EXISTS activities_company_id_fkey;
        ALTER TABLE activities ADD CONSTRAINT activities_company_id_fkey
            FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE SET NULL;
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.referential_constraints rc
        JOIN information_schema.key_column_usage kcu ON rc.constraint_name = kcu.constraint_name
        WHERE kcu.table_name = 'activities' AND kcu.column_name = 'contact_id'
        AND rc.delete_rule = 'CASCADE'
    ) THEN
        ALTER TABLE activities DROP CONSTRAINT IF EXISTS activities_contact_id_fkey;
        ALTER TABLE activities ADD CONSTRAINT activities_contact_id_fkey
            FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL;
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.referential_constraints rc
        JOIN information_schema.key_column_usage kcu ON rc.constraint_name = kcu.constraint_name
        WHERE kcu.table_name = 'activities' AND kcu.column_name = 'deal_id'
        AND rc.delete_rule = 'CASCADE'
    ) THEN
        ALTER TABLE activities DROP CONSTRAINT IF EXISTS activities_deal_id_fkey;
        ALTER TABLE activities ADD CONSTRAINT activities_deal_id_fkey
            FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE SET NULL;
    END IF;
END $$;
