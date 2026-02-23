-- Migration: Phase 4B — JSONB Array Normalization & Time Tracking Consolidation
-- Created: 2026-02-22
-- Description: Normalize JSONB arrays to proper tables (media, menu items, witnesses),
--              consolidate time tracking, consolidate training systems

-- ============================================================================
-- 4.5A: NORMALIZE MEDIA JSONB ARRAYS
-- ============================================================================

-- Unified media gallery table (replaces gallery_urls JSONB on multiple tables)
CREATE TABLE IF NOT EXISTS entity_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    media_type VARCHAR(20) NOT NULL CHECK (media_type IN ('image', 'video', 'audio', 'document', 'embed')),
    url TEXT NOT NULL,
    thumbnail_url TEXT,
    title VARCHAR(255),
    description TEXT,
    alt_text VARCHAR(500),
    mime_type VARCHAR(100),
    file_size BIGINT,
    width INTEGER,
    height INTEGER,
    duration_seconds INTEGER,
    position INTEGER DEFAULT 0,
    is_primary BOOLEAN DEFAULT FALSE,
    is_public BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}',
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_entity_media_org ON entity_media(organization_id);
CREATE INDEX IF NOT EXISTS idx_entity_media_entity ON entity_media(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_entity_media_type ON entity_media(media_type);
CREATE INDEX IF NOT EXISTS idx_entity_media_primary ON entity_media(entity_type, entity_id, is_primary) WHERE is_primary = TRUE;

ALTER TABLE entity_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY entity_media_org ON entity_media FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

-- ============================================================================
-- 4.5B: NORMALIZE CATERING ORDER ITEMS
-- ============================================================================

CREATE TABLE IF NOT EXISTS catering_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    catering_order_id UUID NOT NULL REFERENCES catering_orders(id) ON DELETE CASCADE,
    item_name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50),
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2),
    total_price DECIMAL(10, 2),
    dietary_tags TEXT[],
    allergens TEXT[],
    is_vegetarian BOOLEAN DEFAULT FALSE,
    is_vegan BOOLEAN DEFAULT FALSE,
    is_gluten_free BOOLEAN DEFAULT FALSE,
    is_halal BOOLEAN DEFAULT FALSE,
    is_kosher BOOLEAN DEFAULT FALSE,
    notes TEXT,
    position INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_catering_order_items_order ON catering_order_items(catering_order_id);

ALTER TABLE catering_order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY catering_order_items_org ON catering_order_items FOR ALL
    USING (catering_order_id IN (SELECT id FROM catering_orders WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- ============================================================================
-- 4.5C: NORMALIZE INCIDENT WITNESSES
-- ============================================================================

CREATE TABLE IF NOT EXISTS incident_witnesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_report_id UUID NOT NULL REFERENCES incident_reports(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    contact_info VARCHAR(255),
    role VARCHAR(100),
    statement TEXT,
    statement_date DATE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incident_witnesses_report ON incident_witnesses(incident_report_id);

ALTER TABLE incident_witnesses ENABLE ROW LEVEL SECURITY;
CREATE POLICY incident_witnesses_org ON incident_witnesses FOR ALL
    USING (incident_report_id IN (SELECT id FROM incident_reports WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- ============================================================================
-- 4.5D: NORMALIZE SITE SURVEY ASSESSMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS site_survey_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    site_survey_id UUID NOT NULL REFERENCES site_surveys(id) ON DELETE CASCADE,
    assessment_type VARCHAR(50) NOT NULL CHECK (assessment_type IN (
        'power', 'rigging', 'loading', 'acoustics', 'lighting',
        'staging', 'catering', 'parking', 'accessibility', 'safety',
        'communications', 'weather', 'environmental'
    )),
    rating INTEGER CHECK (rating BETWEEN 1 AND 5),
    notes TEXT,
    requirements TEXT,
    capacity_info JSONB DEFAULT '{}',
    photos JSONB DEFAULT '[]',
    assessed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assessed_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_survey_assessments_survey ON site_survey_assessments(site_survey_id);
CREATE INDEX IF NOT EXISTS idx_site_survey_assessments_type ON site_survey_assessments(assessment_type);

ALTER TABLE site_survey_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY site_survey_assessments_org ON site_survey_assessments FOR ALL
    USING (site_survey_id IN (SELECT id FROM site_surveys WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- ============================================================================
-- 4.3: TIME TRACKING CONSOLIDATION
-- ============================================================================

-- Add missing FK columns to time_entries to serve as SSOT (each checked individually)
ALTER TABLE time_entries ADD COLUMN IF NOT EXISTS timesheet_id UUID;
ALTER TABLE time_entries ADD COLUMN IF NOT EXISTS shift_id UUID;
ALTER TABLE time_entries ADD COLUMN IF NOT EXISTS crew_assignment_id UUID;
ALTER TABLE time_entries ADD COLUMN IF NOT EXISTS entry_type VARCHAR(20) DEFAULT 'manual';
ALTER TABLE time_entries ADD COLUMN IF NOT EXISTS start_time TIMESTAMPTZ;
ALTER TABLE time_entries ADD COLUMN IF NOT EXISTS end_time TIMESTAMPTZ;
ALTER TABLE time_entries ADD COLUMN IF NOT EXISTS break_minutes INTEGER DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_time_entries_timesheet ON time_entries(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_shift ON time_entries(shift_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_crew ON time_entries(crew_assignment_id);

-- ============================================================================
-- 4.4: TRAINING SYSTEM CONSOLIDATION
-- ============================================================================

-- Link training_materials to training_programs for consolidation
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'training_materials' AND column_name = 'training_program_id') THEN
    ALTER TABLE training_materials ADD COLUMN training_program_id UUID REFERENCES training_programs(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_training_materials_program ON training_materials(training_program_id);
END IF; END $$;

-- Link training_completions to training_assignments
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'training_completions' AND column_name = 'assignment_id') THEN
    ALTER TABLE training_completions ADD COLUMN assignment_id UUID REFERENCES training_assignments(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_training_completions_assignment ON training_completions(assignment_id);
END IF; END $$;
