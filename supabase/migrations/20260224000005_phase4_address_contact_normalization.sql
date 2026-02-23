-- Migration: Phase 4A — Address & Contact Normalization
-- Created: 2026-02-22
-- Description: Complete address normalization for remaining tables,
--              normalize inline contact references

-- ============================================================================
-- 4.1: ADDRESS NORMALIZATION (remaining 8 tables)
-- ============================================================================

-- contractors: add address_id (if not already added in phase 3)
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'contractors' AND column_name = 'address_id') THEN
    ALTER TABLE contractors ADD COLUMN address_id UUID REFERENCES addresses(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_contractors_address ON contractors(address_id);
END IF; END $$;

-- accommodations: add address_id for hotel location
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'accommodations' AND column_name = 'address_id') THEN
    ALTER TABLE accommodations ADD COLUMN address_id UUID REFERENCES addresses(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_accommodations_address ON accommodations(address_id);
END IF; END $$;

-- purchase_orders: add shipping_address_id
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'purchase_orders' AND column_name = 'shipping_address_id') THEN
    ALTER TABLE purchase_orders ADD COLUMN shipping_address_id UUID REFERENCES addresses(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_purchase_orders_shipping_addr ON purchase_orders(shipping_address_id);
END IF; END $$;

-- transportation: add departure/arrival address FKs
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'transportation' AND column_name = 'departure_address_id') THEN
    ALTER TABLE transportation ADD COLUMN departure_address_id UUID REFERENCES addresses(id) ON DELETE SET NULL;
    ALTER TABLE transportation ADD COLUMN arrival_address_id UUID REFERENCES addresses(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_transportation_departure_addr ON transportation(departure_address_id);
    CREATE INDEX IF NOT EXISTS idx_transportation_arrival_addr ON transportation(arrival_address_id);
END IF; END $$;

-- opportunities: add address_id
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'opportunities' AND column_name = 'address_id') THEN
    ALTER TABLE opportunities ADD COLUMN address_id UUID REFERENCES addresses(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_opportunities_address ON opportunities(address_id);
END IF; END $$;

-- marketplace_listings: add address_id
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'marketplace_listings' AND column_name = 'address_id') THEN
    ALTER TABLE marketplace_listings ADD COLUMN address_id UUID REFERENCES addresses(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_marketplace_listings_address ON marketplace_listings(address_id);
END IF; END $$;

-- ============================================================================
-- 4.2: NORMALIZE INLINE CONTACT REFERENCES
-- ============================================================================

-- talent_profiles: replace inline manager/agent info with contact FKs
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'talent_profiles' AND column_name = 'manager_contact_id') THEN
    ALTER TABLE talent_profiles ADD COLUMN manager_contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL;
    ALTER TABLE talent_profiles ADD COLUMN agent_contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_talent_profiles_manager ON talent_profiles(manager_contact_id);
    CREATE INDEX IF NOT EXISTS idx_talent_profiles_agent ON talent_profiles(agent_contact_id);
END IF; END $$;

-- venues: replace inline contact info with contact FK
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'venues' AND column_name = 'primary_contact_id') THEN
    ALTER TABLE venues ADD COLUMN primary_contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_venues_primary_contact ON venues(primary_contact_id);
END IF; END $$;

-- locations: replace inline contact info with contact FK
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'locations' AND column_name = 'primary_contact_id') THEN
    ALTER TABLE locations ADD COLUMN primary_contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_locations_primary_contact ON locations(primary_contact_id);
END IF; END $$;

-- catering_orders: replace vendor_name/contact with company FK (if not already done)
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'catering_orders' AND column_name = 'vendor_id') THEN
    ALTER TABLE catering_orders ADD COLUMN vendor_id UUID REFERENCES companies(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_catering_orders_vendor ON catering_orders(vendor_id);
END IF; END $$;

-- transportation: replace driver_name/phone with contact FK
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'transportation' AND column_name = 'driver_contact_id') THEN
    ALTER TABLE transportation ADD COLUMN driver_contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_transportation_driver ON transportation(driver_contact_id);
END IF; END $$;

-- accommodations: replace guest info with user/contact FK
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'accommodations' AND column_name = 'guest_user_id') THEN
    ALTER TABLE accommodations ADD COLUMN guest_user_id UUID REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE accommodations ADD COLUMN guest_contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_accommodations_guest_user ON accommodations(guest_user_id);
    CREATE INDEX IF NOT EXISTS idx_accommodations_guest_contact ON accommodations(guest_contact_id);
END IF; END $$;

-- ============================================================================
-- 4.3: UNIFIED FILE ATTACHMENTS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS file_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    file_name VARCHAR(500) NOT NULL,
    file_type VARCHAR(100),
    file_size BIGINT,
    mime_type VARCHAR(255),
    storage_path TEXT NOT NULL,
    storage_bucket VARCHAR(100) DEFAULT 'attachments',
    thumbnail_path TEXT,
    description TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_file_attachments_org ON file_attachments(organization_id);
CREATE INDEX IF NOT EXISTS idx_file_attachments_entity ON file_attachments(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_file_attachments_uploaded_by ON file_attachments(uploaded_by);

ALTER TABLE file_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY file_attachments_org ON file_attachments FOR ALL
    USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()));

DROP TRIGGER IF EXISTS update_file_attachments_updated_at ON file_attachments;
CREATE TRIGGER update_file_attachments_updated_at BEFORE UPDATE ON file_attachments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
