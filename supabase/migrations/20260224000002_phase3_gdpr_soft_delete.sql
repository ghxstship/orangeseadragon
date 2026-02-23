-- Migration: Phase 3A — GDPR & Soft Delete
-- Created: 2026-02-22
-- Description: Add deleted_at to PII tables, GDPR consent/processing tables

-- ============================================================================
-- SOFT DELETE ON ALL PII TABLES
-- ============================================================================

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'contacts' AND column_name = 'deleted_at') THEN
    ALTER TABLE contacts ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE contacts ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_contacts_deleted ON contacts(deleted_at) WHERE deleted_at IS NOT NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'companies' AND column_name = 'deleted_at') THEN
    ALTER TABLE companies ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE companies ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deals' AND column_name = 'deleted_at') THEN
    ALTER TABLE deals ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE deals ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'invoices' AND column_name = 'deleted_at') THEN
    ALTER TABLE invoices ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE invoices ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'expenses' AND column_name = 'deleted_at') THEN
    ALTER TABLE expenses ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE expenses ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'contracts' AND column_name = 'deleted_at') THEN
    ALTER TABLE contracts ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE contracts ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'talent_profiles' AND column_name = 'deleted_at') THEN
    ALTER TABLE talent_profiles ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE talent_profiles ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'talent_bookings' AND column_name = 'deleted_at') THEN
    ALTER TABLE talent_bookings ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE talent_bookings ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'documents' AND column_name = 'deleted_at') THEN
    ALTER TABLE documents ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE documents ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'community_members' AND column_name = 'deleted_at') THEN
    ALTER TABLE community_members ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE community_members ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'marketplace_listings' AND column_name = 'deleted_at') THEN
    ALTER TABLE marketplace_listings ADD COLUMN deleted_at TIMESTAMPTZ;
    ALTER TABLE marketplace_listings ADD COLUMN deleted_by UUID REFERENCES users(id) ON DELETE SET NULL;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'guest_list_entries' AND column_name = 'deleted_at') THEN
    ALTER TABLE guest_list_entries ADD COLUMN deleted_at TIMESTAMPTZ;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'newsletter_subscribers' AND column_name = 'deleted_at') THEN
    ALTER TABLE newsletter_subscribers ADD COLUMN deleted_at TIMESTAMPTZ;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ticket_orders' AND column_name = 'deleted_at') THEN
    ALTER TABLE ticket_orders ADD COLUMN deleted_at TIMESTAMPTZ;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'form_submissions' AND column_name = 'deleted_at') THEN
    ALTER TABLE form_submissions ADD COLUMN deleted_at TIMESTAMPTZ;
END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'contact_submissions' AND column_name = 'deleted_at') THEN
    ALTER TABLE contact_submissions ADD COLUMN deleted_at TIMESTAMPTZ;
END IF; END $$;

-- ============================================================================
-- GDPR CONSENT TRACKING
-- ============================================================================

CREATE TABLE IF NOT EXISTS data_processing_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    purpose VARCHAR(255) NOT NULL,
    legal_basis VARCHAR(50) NOT NULL CHECK (legal_basis IN (
        'consent', 'contract', 'legal_obligation', 'vital_interest',
        'public_task', 'legitimate_interest'
    )),
    description TEXT,
    consent_given_at TIMESTAMPTZ,
    consent_withdrawn_at TIMESTAMPTZ,
    consent_source VARCHAR(100),
    consent_ip_address INET,
    data_categories TEXT[],
    retention_period_days INTEGER,
    retention_expires_at TIMESTAMPTZ,
    third_party_sharing BOOLEAN DEFAULT FALSE,
    third_party_details TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dpc_org ON data_processing_consents(organization_id);
CREATE INDEX IF NOT EXISTS idx_dpc_entity ON data_processing_consents(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_dpc_active ON data_processing_consents(organization_id, is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_dpc_retention ON data_processing_consents(retention_expires_at) WHERE retention_expires_at IS NOT NULL;

-- Data Processing Activities Register (GDPR Art. 30)
CREATE TABLE IF NOT EXISTS data_processing_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    purpose TEXT NOT NULL,
    legal_basis VARCHAR(50) NOT NULL,
    data_categories TEXT[] NOT NULL,
    data_subjects TEXT[] NOT NULL,
    recipients TEXT[],
    third_country_transfers TEXT[],
    safeguards TEXT,
    retention_policy TEXT,
    retention_period_days INTEGER,
    technical_measures TEXT,
    organizational_measures TEXT,
    dpia_required BOOLEAN DEFAULT FALSE,
    dpia_conducted_at TIMESTAMPTZ,
    dpia_document_url TEXT,
    responsible_person_id UUID REFERENCES users(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_reviewed_at TIMESTAMPTZ,
    next_review_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_dpa_org ON data_processing_activities(organization_id);

-- Data Transfer Records (cross-border)
CREATE TABLE IF NOT EXISTS data_transfer_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    processing_activity_id UUID REFERENCES data_processing_activities(id) ON DELETE SET NULL,
    source_country CHAR(2) NOT NULL,
    destination_country CHAR(2) NOT NULL,
    transfer_mechanism VARCHAR(100) NOT NULL,
    recipient_name VARCHAR(255) NOT NULL,
    recipient_type VARCHAR(50),
    data_categories TEXT[],
    safeguards TEXT,
    adequacy_decision BOOLEAN DEFAULT FALSE,
    transfer_date DATE NOT NULL,
    is_ongoing BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_dtr_org ON data_transfer_records(organization_id);

-- GDPR consent fields on contacts
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'contacts' AND column_name = 'gdpr_consent_date') THEN
    ALTER TABLE contacts ADD COLUMN gdpr_consent_date TIMESTAMPTZ;
    ALTER TABLE contacts ADD COLUMN gdpr_consent_source VARCHAR(100);
    ALTER TABLE contacts ADD COLUMN do_not_call BOOLEAN DEFAULT FALSE;
    ALTER TABLE contacts ADD COLUMN do_not_email BOOLEAN DEFAULT FALSE;
    ALTER TABLE contacts ADD COLUMN email_opt_out_date TIMESTAMPTZ;
    ALTER TABLE contacts ADD COLUMN preferred_language VARCHAR(10);
    ALTER TABLE contacts ADD COLUMN preferred_timezone VARCHAR(50);
    ALTER TABLE contacts ADD COLUMN salutation VARCHAR(20);
    ALTER TABLE contacts ADD COLUMN middle_name VARCHAR(100);
    ALTER TABLE contacts ADD COLUMN suffix VARCHAR(20);
    ALTER TABLE contacts ADD COLUMN lead_source VARCHAR(100);
    ALTER TABLE contacts ADD COLUMN lead_score INTEGER DEFAULT 0;
END IF; END $$;

-- RLS
ALTER TABLE data_processing_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_processing_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_transfer_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY dpc_org ON data_processing_consents FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY dpa_org ON data_processing_activities FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));
CREATE POLICY dtr_org ON data_transfer_records FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- Triggers
DROP TRIGGER IF EXISTS update_dpc_updated_at ON data_processing_consents;
CREATE TRIGGER update_dpc_updated_at BEFORE UPDATE ON data_processing_consents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS update_dpa_updated_at ON data_processing_activities;
CREATE TRIGGER update_dpa_updated_at BEFORE UPDATE ON data_processing_activities FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
