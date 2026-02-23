-- Migration: Phase 1 — Critical Data Integrity
-- Created: 2026-02-22
-- Description: Standardize org_id → organization_id, fix FK references,
--              add missing FKs, replace UUID[] arrays with junction tables,
--              add counter maintenance triggers

-- ============================================================================
-- PHASE 1.1: STANDARDIZE org_id → organization_id
-- ============================================================================

-- payroll_runs: rename org_id → organization_id
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'payroll_runs' AND column_name = 'org_id'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'payroll_runs' AND column_name = 'organization_id'
    ) THEN
        ALTER TABLE payroll_runs RENAME COLUMN org_id TO organization_id;
    END IF;
END $$;

-- project_resources: rename org_id → organization_id
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'project_resources' AND column_name = 'org_id'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'project_resources' AND column_name = 'organization_id'
    ) THEN
        ALTER TABLE project_resources RENAME COLUMN org_id TO organization_id;
    END IF;
END $$;

-- time_entries: rename org_id → organization_id
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'time_entries' AND column_name = 'org_id'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'time_entries' AND column_name = 'organization_id'
    ) THEN
        ALTER TABLE time_entries RENAME COLUMN org_id TO organization_id;
    END IF;
END $$;

-- Recreate the weekly view with standardized column name
DROP VIEW IF EXISTS time_entries_weekly;
CREATE VIEW time_entries_weekly AS
SELECT
    organization_id,
    user_id,
    project_id,
    DATE_TRUNC('week', date) AS week_start,
    SUM(hours) AS total_hours,
    SUM(CASE WHEN billable THEN hours ELSE 0 END) AS billable_hours,
    COUNT(*) AS entry_count
FROM time_entries
GROUP BY organization_id, user_id, project_id, DATE_TRUNC('week', date);

-- Update RLS policies to use organization_id
-- payroll_runs
DROP POLICY IF EXISTS "payroll_runs_org_read" ON payroll_runs;
DROP POLICY IF EXISTS "payroll_runs_org_insert" ON payroll_runs;
DROP POLICY IF EXISTS "payroll_runs_org_update" ON payroll_runs;
DROP POLICY IF EXISTS "payroll_runs_org_delete" ON payroll_runs;
CREATE POLICY "payroll_runs_org_read" ON payroll_runs FOR SELECT USING (is_organization_member(organization_id));
CREATE POLICY "payroll_runs_org_insert" ON payroll_runs FOR INSERT WITH CHECK (is_organization_member(organization_id));
CREATE POLICY "payroll_runs_org_update" ON payroll_runs FOR UPDATE USING (is_organization_member(organization_id));
CREATE POLICY "payroll_runs_org_delete" ON payroll_runs FOR DELETE USING (is_organization_member(organization_id));

-- project_resources
DROP POLICY IF EXISTS "project_resources_org_read" ON project_resources;
DROP POLICY IF EXISTS "project_resources_org_insert" ON project_resources;
DROP POLICY IF EXISTS "project_resources_org_update" ON project_resources;
DROP POLICY IF EXISTS "project_resources_org_delete" ON project_resources;
CREATE POLICY "project_resources_org_read" ON project_resources FOR SELECT USING (is_organization_member(organization_id));
CREATE POLICY "project_resources_org_insert" ON project_resources FOR INSERT WITH CHECK (is_organization_member(organization_id));
CREATE POLICY "project_resources_org_update" ON project_resources FOR UPDATE USING (is_organization_member(organization_id));
CREATE POLICY "project_resources_org_delete" ON project_resources FOR DELETE USING (is_organization_member(organization_id));

-- time_entries
DROP POLICY IF EXISTS "time_entries_org_read" ON time_entries;
DROP POLICY IF EXISTS "time_entries_org_insert" ON time_entries;
DROP POLICY IF EXISTS "time_entries_org_update" ON time_entries;
DROP POLICY IF EXISTS "time_entries_org_delete" ON time_entries;
CREATE POLICY "time_entries_org_read" ON time_entries FOR SELECT USING (is_organization_member(organization_id));
CREATE POLICY "time_entries_org_insert" ON time_entries FOR INSERT WITH CHECK (is_organization_member(organization_id));
CREATE POLICY "time_entries_org_update" ON time_entries FOR UPDATE USING (is_organization_member(organization_id));
CREATE POLICY "time_entries_org_delete" ON time_entries FOR DELETE USING (is_organization_member(organization_id));

-- Recreate indexes with standardized name
DROP INDEX IF EXISTS idx_payroll_runs_org;
CREATE INDEX IF NOT EXISTS idx_payroll_runs_organization ON payroll_runs(organization_id);
DROP INDEX IF EXISTS idx_project_resources_org;
CREATE INDEX IF NOT EXISTS idx_project_resources_organization ON project_resources(organization_id);
DROP INDEX IF EXISTS idx_time_entries_org;
CREATE INDEX IF NOT EXISTS idx_time_entries_organization ON time_entries(organization_id);

-- ============================================================================
-- PHASE 1.2: FIX FK REFERENCES (contacts → users)
-- ============================================================================

-- payroll_runs.approved_by_id: change from contacts to users
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints tc
        JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name
        WHERE tc.table_name = 'payroll_runs'
        AND ccu.column_name = 'approved_by_id'
        AND tc.constraint_type = 'FOREIGN KEY'
        AND ccu.table_name = 'contacts'
    ) THEN
        -- Drop the old FK
        ALTER TABLE payroll_runs DROP CONSTRAINT IF EXISTS payroll_runs_approved_by_id_fkey;
        -- Add new FK to users
        ALTER TABLE payroll_runs
            ADD CONSTRAINT fk_payroll_runs_approved_by
            FOREIGN KEY (approved_by_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
END $$;

-- payroll_items.employee_id: change from contacts to users
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints tc
        JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name
        WHERE tc.table_name = 'payroll_items'
        AND ccu.column_name = 'employee_id'
        AND tc.constraint_type = 'FOREIGN KEY'
        AND ccu.table_name = 'contacts'
    ) THEN
        ALTER TABLE payroll_items DROP CONSTRAINT IF EXISTS payroll_items_employee_id_fkey;
        ALTER TABLE payroll_items
            ADD CONSTRAINT fk_payroll_items_employee
            FOREIGN KEY (employee_id) REFERENCES users(id) ON DELETE RESTRICT;
    END IF;
END $$;

-- project_resources.contact_id: add user_id column, keep contact_id for external resources
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'project_resources' AND column_name = 'user_id'
    ) THEN
        ALTER TABLE project_resources ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_project_resources_user ON project_resources(user_id);
        COMMENT ON COLUMN project_resources.user_id IS 'Internal user reference (preferred). Use contact_id only for external resources.';
    END IF;
END $$;

-- time_entries.approved_by_id: change from contacts to users
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints tc
        JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name
        WHERE tc.table_name = 'time_entries'
        AND ccu.column_name = 'approved_by_id'
        AND tc.constraint_type = 'FOREIGN KEY'
        AND ccu.table_name = 'contacts'
    ) THEN
        ALTER TABLE time_entries DROP CONSTRAINT IF EXISTS time_entries_approved_by_id_fkey;
        ALTER TABLE time_entries
            ADD CONSTRAINT fk_time_entries_approved_by
            FOREIGN KEY (approved_by_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ============================================================================
-- PHASE 1.3: ADD MISSING FOREIGN KEYS
-- ============================================================================

-- catering_orders: add vendor_id (references companies)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'catering_orders' AND column_name = 'vendor_id'
    ) THEN
        ALTER TABLE catering_orders ADD COLUMN vendor_id UUID REFERENCES companies(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_catering_orders_vendor ON catering_orders(vendor_id);
    END IF;
END $$;

-- runsheet_items: add talent FK if talent_id exists
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'runsheet_items' AND column_name = 'talent_id'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name
        WHERE tc.table_name = 'runsheet_items'
        AND kcu.column_name = 'talent_id'
        AND tc.constraint_type = 'FOREIGN KEY'
    ) THEN
        ALTER TABLE runsheet_items
            ADD CONSTRAINT fk_runsheet_items_talent
            FOREIGN KEY (talent_id) REFERENCES talent_profiles(id) ON DELETE SET NULL;
    END IF;
END $$;

-- talent_bookings → invoices link
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'talent_bookings' AND column_name = 'invoice_id'
    ) THEN
        ALTER TABLE talent_bookings ADD COLUMN invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_talent_bookings_invoice ON talent_bookings(invoice_id);
    END IF;
END $$;

-- expenses → invoices link (billable expense invoicing)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'expenses' AND column_name = 'invoice_id'
    ) THEN
        ALTER TABLE expenses ADD COLUMN invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_expenses_invoice ON expenses(invoice_id);
    END IF;
END $$;

-- invoices → contracts link
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'invoices' AND column_name = 'contract_id'
    ) THEN
        ALTER TABLE invoices ADD COLUMN contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_invoices_contract ON invoices(contract_id);
    END IF;
END $$;

-- invoices → purchase_orders link
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'invoices' AND column_name = 'purchase_order_id'
    ) THEN
        ALTER TABLE invoices ADD COLUMN purchase_order_id UUID REFERENCES purchase_orders(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_invoices_purchase_order ON invoices(purchase_order_id);
    END IF;
END $$;

-- crew_assignments → timesheet_entries link
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables WHERE table_name = 'timesheet_entries'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'timesheet_entries' AND column_name = 'crew_assignment_id'
    ) THEN
        ALTER TABLE timesheet_entries ADD COLUMN crew_assignment_id UUID REFERENCES crew_assignments(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_timesheet_entries_crew_assignment ON timesheet_entries(crew_assignment_id);
    END IF;
END $$;

-- training_programs → compliance_policies link
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'training_programs' AND column_name = 'policy_id'
    ) THEN
        ALTER TABLE training_programs ADD COLUMN policy_id UUID REFERENCES compliance_policies(id) ON DELETE SET NULL;
        CREATE INDEX IF NOT EXISTS idx_training_programs_policy ON training_programs(policy_id);
    END IF;
END $$;

-- ============================================================================
-- PHASE 1.4: REPLACE UUID[] ARRAYS WITH JUNCTION TABLES
-- ============================================================================

-- 1. certification_type_departments
CREATE TABLE IF NOT EXISTS certification_type_departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certification_type_id UUID NOT NULL REFERENCES certification_types(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(certification_type_id, department_id)
);
CREATE INDEX IF NOT EXISTS idx_cert_type_depts_cert ON certification_type_departments(certification_type_id);
CREATE INDEX IF NOT EXISTS idx_cert_type_depts_dept ON certification_type_departments(department_id);

-- 2. certification_type_positions
CREATE TABLE IF NOT EXISTS certification_type_positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certification_type_id UUID NOT NULL REFERENCES certification_types(id) ON DELETE CASCADE,
    position_id UUID NOT NULL REFERENCES positions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(certification_type_id, position_id)
);
CREATE INDEX IF NOT EXISTS idx_cert_type_pos_cert ON certification_type_positions(certification_type_id);
CREATE INDEX IF NOT EXISTS idx_cert_type_pos_pos ON certification_type_positions(position_id);

-- 3. crew_position_certifications
CREATE TABLE IF NOT EXISTS crew_position_certifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crew_call_position_id UUID NOT NULL REFERENCES crew_call_positions(id) ON DELETE CASCADE,
    certification_type_id UUID NOT NULL REFERENCES certification_types(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(crew_call_position_id, certification_type_id)
);
CREATE INDEX IF NOT EXISTS idx_crew_pos_certs_pos ON crew_position_certifications(crew_call_position_id);
CREATE INDEX IF NOT EXISTS idx_crew_pos_certs_cert ON crew_position_certifications(certification_type_id);

-- 4. crew_position_skills
CREATE TABLE IF NOT EXISTS crew_position_skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    crew_call_position_id UUID NOT NULL REFERENCES crew_call_positions(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(crew_call_position_id, skill_id)
);
CREATE INDEX IF NOT EXISTS idx_crew_pos_skills_pos ON crew_position_skills(crew_call_position_id);
CREATE INDEX IF NOT EXISTS idx_crew_pos_skills_skill ON crew_position_skills(skill_id);

-- 5. training_program_departments
CREATE TABLE IF NOT EXISTS training_program_departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    training_program_id UUID NOT NULL REFERENCES training_programs(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(training_program_id, department_id)
);
CREATE INDEX IF NOT EXISTS idx_train_prog_depts_prog ON training_program_departments(training_program_id);
CREATE INDEX IF NOT EXISTS idx_train_prog_depts_dept ON training_program_departments(department_id);

-- 6. training_program_positions
CREATE TABLE IF NOT EXISTS training_program_positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    training_program_id UUID NOT NULL REFERENCES training_programs(id) ON DELETE CASCADE,
    position_id UUID NOT NULL REFERENCES positions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(training_program_id, position_id)
);
CREATE INDEX IF NOT EXISTS idx_train_prog_pos_prog ON training_program_positions(training_program_id);
CREATE INDEX IF NOT EXISTS idx_train_prog_pos_pos ON training_program_positions(position_id);

-- 7. training_material_departments
CREATE TABLE IF NOT EXISTS training_material_departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    training_material_id UUID NOT NULL REFERENCES training_materials(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(training_material_id, department_id)
);
CREATE INDEX IF NOT EXISTS idx_train_mat_depts_mat ON training_material_departments(training_material_id);
CREATE INDEX IF NOT EXISTS idx_train_mat_depts_dept ON training_material_departments(department_id);

-- 8. training_material_positions
CREATE TABLE IF NOT EXISTS training_material_positions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    training_material_id UUID NOT NULL REFERENCES training_materials(id) ON DELETE CASCADE,
    position_id UUID NOT NULL REFERENCES positions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(training_material_id, position_id)
);
CREATE INDEX IF NOT EXISTS idx_train_mat_pos_mat ON training_material_positions(training_material_id);
CREATE INDEX IF NOT EXISTS idx_train_mat_pos_pos ON training_material_positions(position_id);

-- 9. audit_schedule_auditors
CREATE TABLE IF NOT EXISTS audit_schedule_auditors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_schedule_id UUID NOT NULL REFERENCES audit_schedules(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'auditor',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(audit_schedule_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_audit_sched_auditors_sched ON audit_schedule_auditors(audit_schedule_id);
CREATE INDEX IF NOT EXISTS idx_audit_sched_auditors_user ON audit_schedule_auditors(user_id);

-- Enable RLS on all new junction tables
ALTER TABLE certification_type_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE certification_type_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_position_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE crew_position_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_program_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_program_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_material_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_material_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_schedule_auditors ENABLE ROW LEVEL SECURITY;

-- RLS policies for junction tables (via parent org membership)
CREATE POLICY cert_type_depts_org ON certification_type_departments FOR ALL
    USING (certification_type_id IN (SELECT id FROM certification_types WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

CREATE POLICY cert_type_pos_org ON certification_type_positions FOR ALL
    USING (certification_type_id IN (SELECT id FROM certification_types WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

CREATE POLICY crew_pos_certs_org ON crew_position_certifications FOR ALL
    USING (crew_call_position_id IN (SELECT id FROM crew_call_positions WHERE crew_call_id IN (SELECT id FROM crew_calls WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()))));

CREATE POLICY crew_pos_skills_org ON crew_position_skills FOR ALL
    USING (crew_call_position_id IN (SELECT id FROM crew_call_positions WHERE crew_call_id IN (SELECT id FROM crew_calls WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()))));

CREATE POLICY train_prog_depts_org ON training_program_departments FOR ALL
    USING (training_program_id IN (SELECT id FROM training_programs WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

CREATE POLICY train_prog_pos_org ON training_program_positions FOR ALL
    USING (training_program_id IN (SELECT id FROM training_programs WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

CREATE POLICY train_mat_depts_org ON training_material_departments FOR ALL
    USING (training_material_id IN (SELECT id FROM training_materials WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

CREATE POLICY train_mat_pos_org ON training_material_positions FOR ALL
    USING (training_material_id IN (SELECT id FROM training_materials WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

CREATE POLICY audit_sched_auditors_org ON audit_schedule_auditors FOR ALL
    USING (audit_schedule_id IN (SELECT id FROM audit_schedules WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- ============================================================================
-- PHASE 1.5: COUNTER MAINTENANCE TRIGGERS
-- ============================================================================

-- Generic counter trigger function
CREATE OR REPLACE FUNCTION update_counter()
RETURNS TRIGGER AS $$
DECLARE
    parent_table TEXT;
    parent_id_col TEXT;
    counter_col TEXT;
    parent_id_val UUID;
BEGIN
    parent_table := TG_ARGV[0];
    parent_id_col := TG_ARGV[1];
    counter_col := TG_ARGV[2];

    IF TG_OP = 'INSERT' THEN
        EXECUTE format('UPDATE %I SET %I = %I + 1 WHERE id = $1', parent_table, counter_col, counter_col)
        USING NEW.guest_list_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        EXECUTE format('UPDATE %I SET %I = %I - 1 WHERE id = $1', parent_table, counter_col, counter_col)
        USING OLD.guest_list_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- guest_lists.entries_count ← guest_list_entries
CREATE OR REPLACE FUNCTION update_guest_list_entries_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE guest_lists SET entries_count = entries_count + 1 WHERE id = NEW.guest_list_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE guest_lists SET entries_count = entries_count - 1 WHERE id = OLD.guest_list_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_guest_list_entries_count ON guest_list_entries;
CREATE TRIGGER trg_guest_list_entries_count
    AFTER INSERT OR DELETE ON guest_list_entries
    FOR EACH ROW EXECUTE FUNCTION update_guest_list_entries_count();

-- guest_lists.checked_in_count ← guest_list_entries (on status change to checked_in)
CREATE OR REPLACE FUNCTION update_guest_list_checkin_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.status = 'checked_in' AND (OLD.status IS DISTINCT FROM 'checked_in') THEN
            UPDATE guest_lists SET checked_in_count = checked_in_count + 1 WHERE id = NEW.guest_list_id;
        ELSIF OLD.status = 'checked_in' AND NEW.status != 'checked_in' THEN
            UPDATE guest_lists SET checked_in_count = checked_in_count - 1 WHERE id = NEW.guest_list_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_guest_list_checkin_count ON guest_list_entries;
CREATE TRIGGER trg_guest_list_checkin_count
    AFTER UPDATE ON guest_list_entries
    FOR EACH ROW EXECUTE FUNCTION update_guest_list_checkin_count();

-- discussions.replies_count ← discussion_replies
CREATE OR REPLACE FUNCTION update_discussion_replies_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE discussions SET replies_count = replies_count + 1, last_reply_at = NOW(), last_reply_by = NEW.author_id WHERE id = NEW.discussion_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE discussions SET replies_count = replies_count - 1 WHERE id = OLD.discussion_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_discussion_replies_count ON discussion_replies;
CREATE TRIGGER trg_discussion_replies_count
    AFTER INSERT OR DELETE ON discussion_replies
    FOR EACH ROW EXECUTE FUNCTION update_discussion_replies_count();

-- ticket_types.quantity_sold ← tickets
CREATE OR REPLACE FUNCTION update_ticket_type_sold_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE ticket_types SET quantity_sold = quantity_sold + 1 WHERE id = NEW.ticket_type_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE ticket_types SET quantity_sold = quantity_sold - 1 WHERE id = OLD.ticket_type_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ticket_type_sold_count ON tickets;
CREATE TRIGGER trg_ticket_type_sold_count
    AFTER INSERT OR DELETE ON tickets
    FOR EACH ROW EXECUTE FUNCTION update_ticket_type_sold_count();

-- training_sessions.enrolled_count ← training_session_attendees
CREATE OR REPLACE FUNCTION update_training_session_enrolled_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE training_sessions SET enrolled_count = enrolled_count + 1 WHERE id = NEW.session_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE training_sessions SET enrolled_count = enrolled_count - 1 WHERE id = OLD.session_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_training_session_enrolled ON training_session_attendees;
CREATE TRIGGER trg_training_session_enrolled
    AFTER INSERT OR DELETE ON training_session_attendees
    FOR EACH ROW EXECUTE FUNCTION update_training_session_enrolled_count();

-- community_members.followers_count / following_count ← community_follows
CREATE OR REPLACE FUNCTION update_community_follow_counts()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE community_members SET following_count = following_count + 1 WHERE id = NEW.follower_id;
        UPDATE community_members SET followers_count = followers_count + 1 WHERE id = NEW.following_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE community_members SET following_count = following_count - 1 WHERE id = OLD.follower_id;
        UPDATE community_members SET followers_count = followers_count - 1 WHERE id = OLD.following_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_community_follow_counts ON community_follows;
CREATE TRIGGER trg_community_follow_counts
    AFTER INSERT OR DELETE ON community_follows
    FOR EACH ROW EXECUTE FUNCTION update_community_follow_counts();
