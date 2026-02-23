# Document Template Library — Implementation Plan

## Executive Summary

A **Document Template Library** for the core module, architecturally mirroring the workflow catalog (`src/lib/workflows/catalog/`), that provides a browsable, installable, multi-level-customizable catalog of document templates. Templates cascade through four scopes: **Organization → Department → Team → Individual** — the same pattern as the preference cascade service but applied to document content, structure, and variables.

---

## 1. Architecture Overview

### 1.1 Parallel to Workflow Catalog

| Workflow Catalog | Document Template Library |
|---|---|
| `plugin-registry.ts` — `WorkflowPlugin` type | `template-registry.ts` — `DocumentTemplateDefinition` type |
| `plugins/*.ts` — 12 department plugin files | `templates/*.ts` — 12 department template files |
| `index.ts` — aggregation + lookup/filter/search | `index.ts` — aggregation + lookup/filter/search |
| `plugin-templates.ts` — plugin→WorkflowTemplate bridge | `template-renderer.ts` — definition→rendered document bridge |
| `template-bridge.ts` — install/uninstall/toggle | `template-bridge.ts` — install/customize/fork/publish |
| Workflow engine executes installed workflows | Rich-text/PDF renderer produces documents from installed templates |

### 1.2 Multi-Level Customization Cascade

Resolution order (highest priority wins, per field):

```
1. individual   — user's personal override for this template
2. team         — team-level customization (e.g., "Audio Crew")
3. department   — department-level customization (e.g., "Productions")
4. organization — org-level branding/defaults
5. system       — platform-shipped default (read-only seed)
```

Each level can override:
- **Content blocks** (sections of the document body)
- **Variables / merge fields** (default values, visibility, required status)
- **Styling** (logo, colors, fonts, header/footer — tokenized)
- **Approval workflow** (who must sign off before sending)
- **Output format** (PDF, DOCX, HTML, email)
- **Metadata** (tags, category overrides, custom fields)

Enforced values at a higher scope **lock** the field — lower scopes cannot override (same as `org_enforced` in preference cascade).

### 1.3 White-Label Ready

All branding resolves via design tokens and tenant-scoped asset URLs. No hardcoded logos, colors, or company names in template content. Templates use `{{org.logo}}`, `{{org.name}}`, `{{org.address}}` merge fields that resolve at render time from the organization record.

---

## 2. Data Model

### 2.1 Database Tables

```sql
-- System-shipped template definitions (read-only seed data)
CREATE TABLE document_template_definitions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  catalog_number  INTEGER UNIQUE NOT NULL,
  slug            TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  long_description TEXT,
  department      TEXT NOT NULL,        -- maps to PluginDepartment enum
  team            TEXT NOT NULL,
  category        TEXT NOT NULL,
  subcategory     TEXT,
  tags            TEXT[] DEFAULT '{}',
  icon            TEXT NOT NULL,
  output_formats  TEXT[] DEFAULT '{pdf}',
  content_schema  JSONB NOT NULL,       -- section definitions, variable slots, layout
  default_content JSONB NOT NULL,       -- default rich-text content per section
  default_variables JSONB DEFAULT '{}', -- default variable values
  default_styling JSONB DEFAULT '{}',   -- default brand token overrides
  approval_config JSONB DEFAULT '{}',   -- default approval chain
  is_active       BOOLEAN DEFAULT true,
  version         INTEGER DEFAULT 1,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Installed/customized templates (org/dept/team/individual overrides)
CREATE TABLE document_template_instances (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id     UUID NOT NULL REFERENCES document_template_definitions(id),
  organization_id   UUID NOT NULL REFERENCES organizations(id),
  scope             TEXT NOT NULL CHECK (scope IN ('organization', 'department', 'team', 'individual')),
  scope_id          UUID,               -- department_id, team_id, or user_id depending on scope
  name_override     TEXT,               -- NULL = inherit from definition
  content_overrides JSONB DEFAULT '{}', -- per-section content overrides
  variable_overrides JSONB DEFAULT '{}',-- per-variable default overrides
  styling_overrides JSONB DEFAULT '{}', -- brand/styling overrides
  approval_overrides JSONB DEFAULT '{}',-- approval chain overrides
  locked_fields     TEXT[] DEFAULT '{}',-- fields that lower scopes cannot override
  is_active         BOOLEAN DEFAULT true,
  is_default        BOOLEAN DEFAULT false,
  installed_by      UUID REFERENCES auth.users(id),
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),
  UNIQUE(definition_id, organization_id, scope, scope_id)
);

-- Generated documents from templates
CREATE TABLE document_template_outputs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id       UUID NOT NULL REFERENCES document_template_instances(id),
  definition_id     UUID NOT NULL REFERENCES document_template_definitions(id),
  organization_id   UUID NOT NULL REFERENCES organizations(id),
  created_by        UUID NOT NULL REFERENCES auth.users(id),
  entity_type       TEXT,               -- linked entity type (project, deal, invoice, etc.)
  entity_id         UUID,               -- linked entity ID
  title             TEXT NOT NULL,
  resolved_content  JSONB NOT NULL,     -- fully merged content after cascade
  resolved_variables JSONB NOT NULL,    -- fully resolved variable values
  output_format     TEXT NOT NULL DEFAULT 'pdf',
  file_url          TEXT,               -- Supabase Storage URL after generation
  file_size         INTEGER,
  status            TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'pending_approval', 'approved', 'sent', 'archived')),
  approved_by       UUID REFERENCES auth.users(id),
  approved_at       TIMESTAMPTZ,
  sent_at           TIMESTAMPTZ,
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_dti_org_scope ON document_template_instances(organization_id, scope);
CREATE INDEX idx_dti_definition ON document_template_instances(definition_id);
CREATE INDEX idx_dto_entity ON document_template_outputs(entity_type, entity_id);
CREATE INDEX idx_dto_org ON document_template_outputs(organization_id);
CREATE INDEX idx_dto_instance ON document_template_outputs(instance_id);

-- RLS policies (role-aware, using RBAC SSOT)
ALTER TABLE document_template_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_template_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_template_outputs ENABLE ROW LEVEL SECURITY;

-- Definitions: readable by all authenticated, writable by admin+
CREATE POLICY "definitions_read" ON document_template_definitions
  FOR SELECT USING (true);

-- Instances: org-scoped read, scope-aware write
CREATE POLICY "instances_read" ON document_template_instances
  FOR SELECT USING (organization_id = (SELECT organization_id FROM user_roles WHERE user_id = auth.uid() LIMIT 1));

CREATE POLICY "instances_write" ON document_template_instances
  FOR ALL USING (
    organization_id = (SELECT organization_id FROM user_roles WHERE user_id = auth.uid() LIMIT 1)
    AND has_min_role_level(50) -- member+
  );

-- Outputs: org-scoped, creator or admin can manage
CREATE POLICY "outputs_read" ON document_template_outputs
  FOR SELECT USING (organization_id = (SELECT organization_id FROM user_roles WHERE user_id = auth.uid() LIMIT 1));

CREATE POLICY "outputs_write" ON document_template_outputs
  FOR ALL USING (
    organization_id = (SELECT organization_id FROM user_roles WHERE user_id = auth.uid() LIMIT 1)
    AND (created_by = auth.uid() OR has_min_role_level(70))
  );
```

### 2.2 Content Schema Structure

Each template definition declares a `content_schema` that defines the document's structure:

```typescript
interface DocumentContentSchema {
  sections: DocumentSection[];
  variables: DocumentVariable[];
  layout: DocumentLayout;
}

interface DocumentSection {
  key: string;                    // e.g., 'header', 'scope_of_work', 'terms'
  label: string;
  description?: string;
  required: boolean;
  lockable: boolean;              // can higher scopes lock this section?
  content_type: 'richtext' | 'table' | 'signature_block' | 'image' | 'divider';
  default_content: string;        // rich-text HTML or structured JSON
}

interface DocumentVariable {
  key: string;                    // e.g., 'client_name', 'project_start_date'
  label: string;
  type: 'text' | 'number' | 'date' | 'currency' | 'select' | 'boolean' | 'entity_ref';
  required: boolean;
  default?: unknown;
  options?: { label: string; value: string }[];
  entity_ref?: { entity: string; display: string };  // for auto-population
  description?: string;
  lockable: boolean;
}

interface DocumentLayout {
  page_size: 'letter' | 'a4' | 'legal';
  orientation: 'portrait' | 'landscape';
  margins: { top: number; right: number; bottom: number; left: number };
  header: boolean;
  footer: boolean;
  page_numbers: boolean;
  watermark?: string;
}
```

---

## 3. TypeScript Architecture

### 3.1 File Structure

```
src/lib/document-templates/
├── catalog/
│   ├── template-registry.ts          # DocumentTemplateDefinition type (SSOT)
│   ├── index.ts                      # Aggregation + lookup/filter/search
│   ├── template-renderer.ts          # Definition → rendered output bridge
│   ├── template-bridge.ts            # Install/customize/fork/publish
│   └── templates/
│       ├── productions.ts            # Production department templates
│       ├── finance.ts                # Finance department templates
│       ├── people.ts                 # People/HR department templates
│       ├── business.ts               # CRM/Sales department templates
│       ├── operations.ts             # Operations department templates
│       ├── assets.ts                 # Asset management templates
│       ├── compliance.ts             # Compliance/Legal templates
│       ├── core.ts                   # Core/General templates
│       ├── network.ts                # Network/Community templates
│       ├── procurement.ts            # Procurement templates
│       ├── analytics.ts              # Analytics/Reporting templates
│       └── support.ts               # Support/Service templates
├── cascade/
│   ├── resolver.ts                   # Multi-level cascade resolution service
│   └── types.ts                      # Cascade scope types
├── renderer/
│   ├── html-renderer.ts              # Render resolved template to HTML
│   ├── pdf-renderer.ts               # HTML → PDF conversion
│   └── variable-resolver.ts          # Merge field resolution from entity data
├── hooks/
│   ├── use-document-templates.ts     # Browse/filter catalog
│   ├── use-template-instance.ts      # CRUD for installed instances
│   └── use-template-output.ts        # Generate/manage outputs
└── index.ts                          # Barrel export
```

### 3.2 Template Registry Type (SSOT)

```typescript
// src/lib/document-templates/catalog/template-registry.ts

export type TemplateDepartment =
  | 'productions' | 'finance' | 'people' | 'business'
  | 'operations' | 'assets' | 'compliance' | 'core'
  | 'network' | 'procurement' | 'analytics' | 'support';

export type TemplateCategory =
  | 'contract' | 'proposal' | 'report' | 'form' | 'letter'
  | 'memo' | 'certificate' | 'checklist' | 'plan' | 'policy'
  | 'agreement' | 'invoice_doc' | 'statement' | 'notice'
  | 'schedule' | 'specification' | 'manual' | 'guide'
  | 'brief' | 'assessment' | 'log' | 'receipt' | 'permit';

export type OutputFormat = 'pdf' | 'docx' | 'html' | 'email';

export type ReadinessStatus = 'ready' | 'needs_customization' | 'framework_only';

export interface DocumentTemplateDefinition {
  id: string;
  catalogNumber: number;
  slug: string;
  name: string;
  description: string;
  longDescription?: string;
  department: TemplateDepartment;
  team: string;
  category: TemplateCategory;
  subcategory?: string;
  tags: string[];
  icon: string;
  outputFormats: OutputFormat[];
  readinessStatus: ReadinessStatus;
  entityBindings: string[];           // entities this template can be generated from
  contentSchema: DocumentContentSchema;
  defaultContent: Record<string, string>;
  defaultVariables: Record<string, unknown>;
  defaultStyling: Record<string, unknown>;
  approvalConfig: ApprovalConfig;
  estimatedPages: number;
  industryRelevance: string[];        // e.g., ['live_events', 'corporate', 'all']
  complianceRelevance?: string[];     // e.g., ['gdpr', 'osha', 'sox']
}

export interface ApprovalConfig {
  required: boolean;
  approverRoles: string[];
  requiredApprovals: number;
  autoApproveForRoles?: string[];
}
```

### 3.3 Cascade Resolver

```typescript
// src/lib/document-templates/cascade/resolver.ts

export interface CascadeContext {
  organizationId: string;
  departmentId?: string;
  teamId?: string;
  userId: string;
}

export interface ResolvedTemplate {
  definitionId: string;
  name: string;
  content: Record<string, string>;      // section key → resolved content
  variables: Record<string, unknown>;   // variable key → resolved default
  styling: Record<string, unknown>;     // styling key → resolved value
  approvalConfig: ApprovalConfig;
  lockedFields: string[];               // fields locked by higher scopes
  sourceMap: Record<string, string>;    // field → scope that provided the value
}

// Resolution: walk from individual → team → department → organization → system
// First non-null value wins, unless a higher scope has locked the field
```

---

## 4. Complete Template Catalog

### 4.1 Productions Department (24 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 1 | Tech Rider | specification | Technical | event, venue | live_events |
| 2 | Call Sheet | schedule | Production Mgmt | event, project | live_events, film |
| 3 | Settlement Sheet | statement | Finance | event, settlement | live_events |
| 4 | Advance Sheet | checklist | Advancing | event, venue | live_events |
| 5 | Equipment Pull List | checklist | Technical | event, project | live_events |
| 6 | Safety Plan | plan | Safety | event, venue | all |
| 7 | Run of Show | schedule | Production Mgmt | event | live_events |
| 8 | Stage Plot | specification | Technical | event | live_events |
| 9 | Production Schedule | schedule | Production Mgmt | project | all |
| 10 | Wrap Report | report | Production Mgmt | event, project | live_events, film |
| 11 | Post-Mortem / AAR | report | Production Mgmt | project | all |
| 12 | Crew Call | notice | Crew Mgmt | event | live_events, film |
| 13 | Day Sheet | schedule | Production Mgmt | event | live_events |
| 14 | Cue Sheet | schedule | Technical | event | live_events |
| 15 | Load-In / Load-Out Plan | plan | Operations | event, venue | live_events |
| 16 | Rigging Plot | specification | Technical | event, venue | live_events |
| 17 | Power Distribution Plan | specification | Technical | event, venue | live_events |
| 18 | Emergency Action Plan | plan | Safety | event, venue | all |
| 19 | Incident Report | report | Safety | incident | all |
| 20 | Daily Production Report | report | Production Mgmt | event, project | film, live_events |
| 21 | Talent Hospitality Rider | specification | Talent | event, talent_booking | live_events |
| 22 | Guest List | checklist | Front of House | event | live_events |
| 23 | Credentials / Access Pass List | checklist | Security | event | live_events |
| 24 | Show Advance Questionnaire | form | Advancing | event, venue | live_events |

### 4.2 Finance Department (18 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 25 | Invoice | invoice_doc | Accounts Receivable | invoice | all |
| 26 | Credit Note | invoice_doc | Accounts Receivable | credit_note | all |
| 27 | Quote / Estimate | proposal | Sales | quote | all |
| 28 | Purchase Order | form | Accounts Payable | purchase_order | all |
| 29 | Expense Report | report | Expense Mgmt | expense | all |
| 30 | Budget Summary | report | Budget Mgmt | budget | all |
| 31 | Profit & Loss Statement | statement | Financial Reporting | project | all |
| 32 | Cash Flow Forecast | report | Financial Planning | — | all |
| 33 | Payment Receipt | receipt | Accounts Receivable | payment | all |
| 34 | Statement of Account | statement | Accounts Receivable | company | all |
| 35 | Payment Reminder | letter | Collections | invoice | all |
| 36 | Tax Invoice | invoice_doc | Tax & Compliance | invoice | all |
| 37 | Pro Forma Invoice | invoice_doc | Sales | quote, deal | all |
| 38 | Debit Note | invoice_doc | Accounts Payable | — | all |
| 39 | Petty Cash Voucher | receipt | Expense Mgmt | expense | all |
| 40 | Bank Reconciliation Report | report | Treasury | — | all |
| 41 | Payroll Summary | report | Payroll | payroll_run | all |
| 42 | Per Diem Authorization | form | Travel & Expense | — | live_events, corporate |

### 4.3 People / HR Department (16 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 43 | Offer Letter | letter | Recruitment | candidate | all |
| 44 | Employment Contract | contract | HR Admin | employee_profile | all |
| 45 | Contractor Agreement | agreement | HR Admin | employee_profile | all |
| 46 | NDA / Confidentiality Agreement | agreement | Legal/HR | employee_profile, deal | all |
| 47 | Onboarding Checklist | checklist | Onboarding | onboarding_instance | all |
| 48 | Offboarding Checklist | checklist | Offboarding | offboarding_instance | all |
| 49 | Performance Review Form | form | Performance | performance_review | all |
| 50 | Disciplinary Notice | notice | Employee Relations | employee_profile | all |
| 51 | Termination Letter | letter | HR Admin | employee_profile | all |
| 52 | Reference Letter | letter | HR Admin | employee_profile | all |
| 53 | Leave Request Form | form | Leave Mgmt | leave_request | all |
| 54 | Training Completion Certificate | certificate | Learning & Dev | training | all |
| 55 | Crew Deal Memo | agreement | Crew Mgmt | crew_rate_card | live_events, film |
| 56 | Day Rate Agreement | agreement | Crew Mgmt | crew_rate_card | live_events, film |
| 57 | Freelancer Service Agreement | agreement | HR Admin | employee_profile | all |
| 58 | Employee Handbook Acknowledgment | form | Compliance | employee_profile | all |

### 4.4 Business / CRM Department (14 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 59 | Business Proposal | proposal | Sales | deal, company | all |
| 60 | Statement of Work (SOW) | contract | Project Sales | deal, project | all |
| 61 | Master Service Agreement (MSA) | contract | Legal | company | all |
| 62 | Scope Change Order | form | Project Sales | project | all |
| 63 | Client Welcome Packet | guide | Client Success | company | all |
| 64 | Case Study | brief | Marketing | project, company | all |
| 65 | Sponsorship Proposal | proposal | Partnerships | deal, event | live_events |
| 66 | Partnership Agreement | agreement | Partnerships | partner | all |
| 67 | RFP Response | proposal | Sales | rfp_response | all |
| 68 | Meeting Minutes | memo | General | — | all |
| 69 | Follow-Up Letter | letter | Sales | deal, contact | all |
| 70 | Thank You Letter | letter | Client Success | company, contact | all |
| 71 | Renewal Notice | notice | Account Mgmt | contract | all |
| 72 | Price List / Rate Card | schedule | Sales | — | all |

### 4.5 Operations Department (14 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 73 | Venue Contract | contract | Venue Mgmt | venue, event | live_events |
| 74 | Vendor Agreement | agreement | Procurement | vendor, purchase_order | all |
| 75 | Shipping Manifest | form | Logistics | shipment | all |
| 76 | Packing List | checklist | Logistics | shipment | all |
| 77 | Delivery Receipt | receipt | Logistics | shipment | all |
| 78 | Work Order | form | Maintenance | work_order | all |
| 79 | Site Survey Report | report | Venue Mgmt | venue | live_events, corporate |
| 80 | Travel Itinerary | schedule | Travel | travel_request | all |
| 81 | Accommodation Roster | schedule | Travel | event | live_events |
| 82 | Ground Transport Schedule | schedule | Travel | event | live_events |
| 83 | Catering Order | form | Hospitality | catering, event | live_events, corporate |
| 84 | Parking / Access Plan | plan | Venue Mgmt | venue, event | live_events |
| 85 | Weather Contingency Plan | plan | Operations | event | live_events |
| 86 | Daily Site Report | report | Site Mgmt | daily_site_report | all |

### 4.6 Assets Department (10 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 87 | Asset Checkout Form | form | Inventory | asset, reservation | all |
| 88 | Equipment Inspection Report | report | Maintenance | inspection | all |
| 89 | Maintenance Work Order | form | Maintenance | maintenance | all |
| 90 | Asset Transfer Form | form | Inventory | asset_transfer | all |
| 91 | Depreciation Schedule | report | Finance | asset | all |
| 92 | Equipment Rental Agreement | agreement | Rental | asset, reservation | all |
| 93 | Kit Assembly Checklist | checklist | Inventory | asset_kit | all |
| 94 | Damage Report | report | Claims | asset | all |
| 95 | Inventory Audit Report | report | Inventory | — | all |
| 96 | Equipment Return Checklist | checklist | Inventory | reservation | all |

### 4.7 Compliance / Legal Department (12 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 97 | Certificate of Insurance (COI) | certificate | Risk Mgmt | certificate_of_insurance | all |
| 98 | Insurance Claim Form | form | Risk Mgmt | insurance | all |
| 99 | Compliance Audit Report | report | Compliance | — | all |
| 100 | Data Processing Agreement (DPA) | agreement | Privacy | company | all |
| 101 | Privacy Notice | notice | Privacy | — | all |
| 102 | Terms of Service | policy | Legal | — | all |
| 103 | Acceptable Use Policy | policy | IT/Security | — | all |
| 104 | Workplace Safety Policy | policy | Safety | — | all |
| 105 | Anti-Harassment Policy | policy | HR/Legal | — | all |
| 106 | Permit Application | permit | Permitting | permit | live_events |
| 107 | Noise Variance Application | permit | Permitting | permit, venue | live_events |
| 108 | Fire Safety Certificate | certificate | Safety | venue | live_events |

### 4.8 Core / General Department (8 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 109 | General Letter | letter | General | — | all |
| 110 | Internal Memo | memo | General | — | all |
| 111 | Meeting Agenda | form | General | — | all |
| 112 | Project Brief | brief | Project Mgmt | project | all |
| 113 | Change Request Form | form | Project Mgmt | project | all |
| 114 | Approval Request Form | form | General | approval | all |
| 115 | Handover Document | guide | Project Mgmt | project | all |
| 116 | Standard Operating Procedure | manual | Operations | — | all |

### 4.9 Network / Community Department (4 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 117 | Membership Agreement | agreement | Community | — | all |
| 118 | Event Invitation | letter | Events | event | all |
| 119 | Newsletter | letter | Marketing | campaign | all |
| 120 | Community Guidelines | policy | Moderation | — | all |

### 4.10 Procurement Department (6 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 121 | Request for Proposal (RFP) | form | Sourcing | — | all |
| 122 | Request for Quotation (RFQ) | form | Sourcing | — | all |
| 123 | Vendor Evaluation Scorecard | assessment | Vendor Mgmt | — | all |
| 124 | Vendor Onboarding Checklist | checklist | Vendor Mgmt | — | all |
| 125 | Purchase Requisition | form | Purchasing | — | all |
| 126 | Supplier Quality Agreement | agreement | Quality | — | all |

### 4.11 Analytics / Reporting Department (4 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 127 | Executive Summary Report | report | Executive | — | all |
| 128 | KPI Dashboard Export | report | BI | — | all |
| 129 | Quarterly Business Review | report | Account Mgmt | company | all |
| 130 | Year-End Summary | report | Executive | — | all |

### 4.12 Support / Service Department (4 templates)

| # | Template | Category | Team | Entity Binding | Industry |
|---|----------|----------|------|----------------|----------|
| 131 | Support Ticket Summary | report | Support | support_ticket | all |
| 132 | Service Level Agreement (SLA) | agreement | Service Mgmt | company | all |
| 133 | Escalation Report | report | Support | support_ticket | all |
| 134 | Customer Satisfaction Survey | form | Quality | — | all |

**Total: 134 document templates across 12 departments**

---

## 5. Existing Codebase Integration Points

### 5.1 Schemas That Should Bind to Templates

The following existing entity schemas should gain a "Generate Document" action that opens the template selector filtered to compatible templates:

| Schema | Template Bindings |
|--------|-------------------|
| `invoice.ts` | Invoice, Credit Note, Tax Invoice, Pro Forma, Payment Reminder, Statement of Account |
| `deal.ts` | Business Proposal, SOW, NDA, Sponsorship Proposal, Quote |
| `contract.ts` | Employment Contract, Contractor Agreement, MSA, Venue Contract, Vendor Agreement |
| `proposal.ts` | Business Proposal, RFP Response, Sponsorship Proposal |
| `quote.ts` | Quote/Estimate, Pro Forma Invoice |
| `project.ts` | Project Brief, Production Schedule, Wrap Report, Post-Mortem, SOW, P&L |
| `event.ts` (production) | Tech Rider, Call Sheet, Settlement, Run of Show, Safety Plan, Crew Call, Day Sheet, Guest List |
| `employee_profile.ts` | Offer Letter, Employment Contract, NDA, Termination Letter, Reference Letter |
| `candidate.ts` | Offer Letter |
| `venue.ts` | Venue Contract, Site Survey, Safety Plan, Emergency Action Plan |
| `asset.ts` | Checkout Form, Inspection Report, Transfer Form, Rental Agreement, Damage Report |
| `purchase_order.ts` | Purchase Order |
| `expense.ts` | Expense Report, Petty Cash Voucher |
| `shipment.ts` | Shipping Manifest, Packing List, Delivery Receipt |
| `settlement.ts` | Settlement Sheet |
| `budget.ts` | Budget Summary |
| `inspection.ts` | Equipment Inspection Report |
| `incident.ts` | Incident Report |
| `permit.ts` | Permit Application |
| `certificate_of_insurance.ts` | COI |
| `crew_rate_card.ts` | Crew Deal Memo, Day Rate Agreement |
| `talent_booking.ts` | Talent Hospitality Rider |
| `support_ticket.ts` | Support Ticket Summary, Escalation Report |
| `company.ts` | Client Welcome Packet, Statement of Account, QBR |
| `leave_request.ts` | Leave Request Form |
| `performance_review.ts` | Performance Review Form |
| `work_order.ts` | Work Order, Maintenance Work Order |
| `travel_request.ts` | Travel Itinerary |
| `daily_site_report.ts` | Daily Site Report |
| `payroll_run.ts` | Payroll Summary |
| `rfp_response.ts` | RFP Response |

### 5.2 Existing Templates to Migrate

These existing schema-level "templates" should be **subsumed** into the document template library as first-class citizens:

| Current Location | Migration Target |
|---|---|
| `documentTemplate.ts` schema (generic) | Becomes the **instance** management UI — browsing installed templates |
| `emailTemplate.ts` schema | Email-specific templates become a category within the library |
| `reminderTemplate.ts` schema | Payment reminder templates become finance department templates |
| `formTemplate.ts` schema | Form templates become a category within the library |
| `projectTemplate.ts` schema | Remains separate (project structure ≠ document) — but gains "Generate from Template" action |
| `budgetTemplate.ts` schema | Remains separate (budget structure ≠ document) — but gains "Generate Budget Summary" action |
| `onboardingTemplate.ts` schema | Remains separate (checklist ≠ document) — but gains "Generate Onboarding Packet" action |
| `offboardingTemplate.ts` schema | Remains separate (checklist ≠ document) — but gains "Generate Offboarding Packet" action |
| `reportDefinition.ts` schema | Remains separate (BI reports ≠ document) — but gains "Export as Document" action |
| Production doc templates (DB seed) | Migrate 6 seeded templates into the catalog as definitions #1-6 |

### 5.3 Workflow Catalog Integration

The existing workflow plugin `template-auto-population` (#115 in core plugins) should be wired to use the document template library's `variable-resolver.ts` for auto-populating templates from entity data.

---

## 6. API Routes

```
src/app/api/document-templates/
├── catalog/
│   └── route.ts                      # GET — browse system catalog (definitions)
├── instances/
│   ├── route.ts                      # GET (list installed) / POST (install/customize)
│   └── [id]/
│       ├── route.ts                  # GET / PATCH / DELETE
│       └── resolve/
│           └── route.ts              # GET — resolve cascade for this instance
├── generate/
│   └── route.ts                      # POST — generate document from template + entity data
├── outputs/
│   ├── route.ts                      # GET (list generated docs)
│   └── [id]/
│       ├── route.ts                  # GET / PATCH / DELETE
│       ├── approve/
│       │   └── route.ts             # POST — approve generated document
│       ├── send/
│       │   └── route.ts             # POST — send via email
│       └── download/
│           └── route.ts             # GET — download PDF/DOCX
```

---

## 7. UI Components

### 7.1 Template Library Browser (Hub Page)

`src/app/(app)/core/documents/templates/library/page.tsx`

- Department filter sidebar (mirrors workflow catalog)
- Category filter chips
- Search across name/description/tags
- Grid/list view toggle
- Each card shows: icon, name, description, department badge, readiness badge, output formats
- "Install" / "Customize" / "Preview" actions per card

### 7.2 Template Customization Editor

`src/components/document-templates/TemplateCustomizer.tsx`

- Scope selector (org / department / team / individual)
- Section-by-section content editor (rich-text)
- Variable default editor
- Styling panel (logo upload, color overrides, font selection)
- Approval chain configuration
- Lock toggle per field (admin only, for higher scopes)
- Preview pane with live merge

### 7.3 Document Generator

`src/components/document-templates/DocumentGenerator.tsx`

- Template selector (filtered by entity type)
- Variable form (pre-populated from entity data)
- Preview with resolved content
- Output format selector
- Generate / Save Draft / Send actions

### 7.4 Schema Action Integration

Add `generateDocument` row action to all entity schemas listed in §5.1:

```typescript
{
  key: 'generate-document',
  label: 'Generate Document',
  icon: 'FileOutput',
  handler: {
    type: 'modal',
    component: 'DocumentGenerator',
    props: (record) => ({
      entityType: 'invoice',
      entityId: record.id,
      entityData: record,
    }),
  },
}
```

---

## 8. Implementation Phases

### Phase 1: Foundation (Migration + Types + Catalog)
1. Create database migration with 3 tables + RLS + indexes
2. Create `template-registry.ts` with `DocumentTemplateDefinition` type
3. Create 12 department template files with all 134 definitions
4. Create `index.ts` with aggregation, lookup, filter, search utilities
5. Create `cascade/types.ts` and `cascade/resolver.ts`
6. Seed `document_template_definitions` table from catalog

### Phase 2: Backend (API + Services)
1. Create cascade resolution service
2. Create variable resolver service (entity data → merge fields)
3. Create HTML renderer (template + resolved data → HTML)
4. Create all API routes (catalog, instances, generate, outputs)
5. Wire `requirePolicy` guards with RBAC

### Phase 3: Frontend (UI Components)
1. Create Template Library browser page
2. Create TemplateCustomizer component
3. Create DocumentGenerator component
4. Create hooks (`use-document-templates`, `use-template-instance`, `use-template-output`)
5. Add "Generate Document" action to entity schemas

### Phase 4: PDF Generation + Storage
1. Integrate PDF generation (server-side HTML→PDF)
2. Wire Supabase Storage for generated document files
3. Add download/send/approve flows
4. Wire email delivery for sent documents

### Phase 5: Migration + Polish
1. Migrate existing `documentTemplate` records into new system
2. Wire workflow plugin #115 to use new variable resolver
3. Add template analytics (usage counts, popular templates)
4. Add template versioning (track changes over time)
5. Add template sharing (publish team template to org)

---

## 9. Compliance & Governance

- **SSOT**: All template definitions live in TypeScript catalog files; DB seed is derived from them
- **3NF**: Definitions (immutable seed) → Instances (org-scoped overrides) → Outputs (generated docs) — no redundancy
- **RBAC**: Instance creation requires `member+`; org-scope locking requires `admin+`; definition management requires platform admin
- **Privacy**: Document outputs inherit entity-level data classification; PII fields marked in variable definitions
- **Accessibility**: Generated HTML documents include semantic headings, alt text for images, proper reading order
- **i18n**: Template content supports locale-specific variants via the cascade (org can install locale-specific overrides)
- **White-label**: All branding resolves from org tokens; zero platform branding in generated documents
- **Audit trail**: All template installations, customizations, and document generations logged to `activity_feed`

---

## 10. Industry & Department Trend Analysis

### Why These 134 Templates?

The catalog was derived from:

1. **Existing codebase entities** — Every entity schema that produces or consumes a document-like output was mapped to at least one template
2. **Live events industry standards** — Tech riders, call sheets, settlement sheets, advance sheets, run of show, stage plots, crew calls, day sheets, cue sheets, rigging plots, power plans, and hospitality riders are industry-standard documents that every production company needs
3. **Finance/accounting standards** — Invoices, credit notes, purchase orders, statements, receipts, P&L, cash flow, payroll summaries follow GAAP/IFRS document conventions
4. **HR/people management standards** — Offer letters, employment contracts, NDAs, performance reviews, termination letters, reference letters follow employment law requirements across jurisdictions
5. **Compliance/legal requirements** — COIs, DPAs, privacy notices, safety policies, permit applications are legally mandated in most jurisdictions
6. **Project management best practices** — Project briefs, SOWs, change orders, handover documents, post-mortems follow PMI/PRINCE2 conventions
7. **Procurement standards** — RFPs, RFQs, vendor scorecards, purchase requisitions follow procurement best practices
8. **Film/broadcast industry** — Daily production reports, crew deal memos, day rate agreements follow IATSE/union standards

### Gap Analysis vs. Current State

| Current State | Gap | Resolution |
|---|---|---|
| 6 production doc templates seeded in DB | 18 more production templates needed | Catalog templates #1-24 |
| `documentTemplate` schema has 5 categories | 23 categories needed | New `TemplateCategory` type |
| No multi-level customization | Org/dept/team/individual cascade needed | `document_template_instances` table |
| No entity-to-template binding | 30+ schemas need "Generate Document" action | Schema action wiring in Phase 3 |
| No variable auto-population | Entity data → merge field resolution needed | `variable-resolver.ts` |
| No PDF generation pipeline | HTML→PDF server-side rendering needed | Phase 4 |
| Email templates are separate | Should be a category in unified library | Migration in Phase 5 |
