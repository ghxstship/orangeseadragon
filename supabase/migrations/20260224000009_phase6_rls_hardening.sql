-- Migration: Phase 6B — RLS Hardening for Child Tables
-- Created: 2026-02-22
-- Description: Enable RLS on all child/line-item tables that currently lack policies,
--              standardize RLS helper function

-- ============================================================================
-- STANDARDIZED RLS HELPER FUNCTION
-- ============================================================================

CREATE OR REPLACE FUNCTION is_organization_member(org_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM organization_members
        WHERE organization_id = org_id AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================================
-- ENABLE RLS ON CHILD TABLES MISSING POLICIES
-- ============================================================================

-- event_days
ALTER TABLE event_days ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS event_days_org ON event_days;
CREATE POLICY event_days_org ON event_days FOR ALL
    USING (event_id IN (SELECT id FROM events WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- runsheet_items
ALTER TABLE runsheet_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS runsheet_items_org ON runsheet_items;
CREATE POLICY runsheet_items_org ON runsheet_items FOR ALL
    USING (runsheet_id IN (SELECT id FROM runsheets WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- cues
ALTER TABLE cues ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS cues_org ON cues;
CREATE POLICY cues_org ON cues FOR ALL
    USING (cue_sheet_id IN (SELECT id FROM cue_sheets WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- rider_items
ALTER TABLE rider_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS rider_items_org ON rider_items;
CREATE POLICY rider_items_org ON rider_items FOR ALL
    USING (rider_id IN (SELECT id FROM riders WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- setlist_items
ALTER TABLE setlist_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS setlist_items_org ON setlist_items;
CREATE POLICY setlist_items_org ON setlist_items FOR ALL
    USING (setlist_id IN (SELECT id FROM setlists WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- proposal_items
DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'proposal_items') THEN
    ALTER TABLE proposal_items ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS proposal_items_org ON proposal_items;
    CREATE POLICY proposal_items_org ON proposal_items FOR ALL
        USING (proposal_id IN (SELECT id FROM proposals WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));
END IF; END $$;

-- invoice_line_items
ALTER TABLE invoice_line_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS invoice_line_items_org ON invoice_line_items;
CREATE POLICY invoice_line_items_org ON invoice_line_items FOR ALL
    USING (invoice_id IN (SELECT id FROM invoices WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- budget_line_items
ALTER TABLE budget_line_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS budget_line_items_org ON budget_line_items;
CREATE POLICY budget_line_items_org ON budget_line_items FOR ALL
    USING (budget_id IN (SELECT id FROM budgets WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- purchase_requisition_items
ALTER TABLE purchase_requisition_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS purchase_requisition_items_org ON purchase_requisition_items;
CREATE POLICY purchase_requisition_items_org ON purchase_requisition_items FOR ALL
    USING (requisition_id IN (SELECT id FROM purchase_requisitions WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- purchase_order_items
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS purchase_order_items_org ON purchase_order_items;
CREATE POLICY purchase_order_items_org ON purchase_order_items FOR ALL
    USING (purchase_order_id IN (SELECT id FROM purchase_orders WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- deal_products
ALTER TABLE deal_products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS deal_products_org ON deal_products;
CREATE POLICY deal_products_org ON deal_products FOR ALL
    USING (deal_id IN (SELECT id FROM deals WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- deal_team_members
ALTER TABLE deal_team_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS deal_team_members_org ON deal_team_members;
CREATE POLICY deal_team_members_org ON deal_team_members FOR ALL
    USING (deal_id IN (SELECT id FROM deals WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- task_watchers
ALTER TABLE task_watchers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS task_watchers_org ON task_watchers;
CREATE POLICY task_watchers_org ON task_watchers FOR ALL
    USING (task_id IN (SELECT id FROM tasks WHERE project_id IN (SELECT id FROM projects WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()))));

-- task_comments
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS task_comments_org ON task_comments;
CREATE POLICY task_comments_org ON task_comments FOR ALL
    USING (task_id IN (SELECT id FROM tasks WHERE project_id IN (SELECT id FROM projects WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()))));

-- task_attachments
ALTER TABLE task_attachments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS task_attachments_org ON task_attachments;
CREATE POLICY task_attachments_org ON task_attachments FOR ALL
    USING (task_id IN (SELECT id FROM tasks WHERE project_id IN (SELECT id FROM projects WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()))));

-- task_time_entries
ALTER TABLE task_time_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS task_time_entries_org ON task_time_entries;
CREATE POLICY task_time_entries_org ON task_time_entries FOR ALL
    USING (task_id IN (SELECT id FROM tasks WHERE project_id IN (SELECT id FROM projects WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()))));

-- form_fields
ALTER TABLE form_fields ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS form_fields_org ON form_fields;
CREATE POLICY form_fields_org ON form_fields FOR ALL
    USING (form_id IN (SELECT id FROM forms WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- form_submissions
ALTER TABLE form_submissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS form_submissions_org ON form_submissions;
CREATE POLICY form_submissions_org ON form_submissions FOR ALL
    USING (form_id IN (SELECT id FROM forms WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- checklist_template_items
ALTER TABLE checklist_template_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS checklist_template_items_org ON checklist_template_items;
CREATE POLICY checklist_template_items_org ON checklist_template_items FOR ALL
    USING (template_id IN (SELECT id FROM checklist_templates WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- checklist_items
ALTER TABLE checklist_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS checklist_items_org ON checklist_items;
CREATE POLICY checklist_items_org ON checklist_items FOR ALL
    USING (checklist_id IN (SELECT id FROM checklists WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- document_versions
ALTER TABLE document_versions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS document_versions_org ON document_versions;
CREATE POLICY document_versions_org ON document_versions FOR ALL
    USING (document_id IN (SELECT id FROM documents WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- document_comments
ALTER TABLE document_comments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS document_comments_org ON document_comments;
CREATE POLICY document_comments_org ON document_comments FOR ALL
    USING (document_id IN (SELECT id FROM documents WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));

-- document_shares
ALTER TABLE document_shares ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS document_shares_org ON document_shares;
CREATE POLICY document_shares_org ON document_shares FOR ALL
    USING (document_id IN (SELECT id FROM documents WHERE organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())));
