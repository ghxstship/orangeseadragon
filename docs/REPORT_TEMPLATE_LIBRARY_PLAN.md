# Report Template Library — Implementation Plan

## Executive Summary

A **Report Template Library** for the Analytics module, architecturally mirroring the workflow catalog (`src/lib/workflows/catalog/`) and the document template library (`src/lib/document-templates/catalog/`), that provides a browsable, installable, multi-level-customizable catalog of report templates. Templates cascade through four scopes: **Organization → Department → Team → Individual** — the same pattern as the preference cascade service but applied to report configuration, metrics, filters, visualization, and scheduling.

This system **supersedes** the existing flat `src/lib/reports/report-templates.ts` registry (57 templates across 6 categories) by adding:
- Multi-level customization cascade (org/dept/team/individual overrides)
- Installable/forkable templates with per-scope configuration
- 12-department taxonomy (vs current 6-category flat list)
- Industry-relevance tagging for live events, corporate, SaaS, agency verticals
- Scheduled delivery with scope-aware defaults
- White-label branding on exported reports
- **197 report templates** across 12 departments (vs current 57)

---

## 1. Architecture Overview

### 1.1 Parallel to Workflow Catalog & Document Template Library

| Workflow Catalog | Document Template Library | Report Template Library |
|---|---|---|
| `plugin-registry.ts` — `WorkflowPlugin` type | `template-registry.ts` — `DocumentTemplateDefinition` type | `report-registry.ts` — `ReportTemplateDefinition` type |
| `plugins/*.ts` — 12 department plugin files | `templates/*.ts` — 12 department template files | `templates/*.ts` — 12 department report files |
| `index.ts` — aggregation + lookup/filter/search | `index.ts` — aggregation + lookup/filter/search | `index.ts` — aggregation + lookup/filter/search |
| `plugin-templates.ts` — plugin→WorkflowTemplate bridge | `template-renderer.ts` — definition→rendered document bridge | `report-renderer.ts` — definition→executed report bridge |
| `template-bridge.ts` — install/uninstall/toggle | `template-bridge.ts` — install/customize/fork/publish | `report-bridge.ts` — install/customize/fork/schedule |
| Workflow engine executes installed workflows | Rich-text/PDF renderer produces documents | Report engine queries data + renders charts/tables |

### 1.2 Multi-Level Customization Cascade

Resolution order (highest priority wins, per field):

```
1. individual   — user's personal override for this report template
2. team         — team-level customization (e.g., "Audio Crew")
3. department   — department-level customization (e.g., "Productions")
4. organization — org-level branding/defaults/enforced metrics
5. system       — platform-shipped default (read-only seed)
```

Each level can override:
- **Metrics** (which KPIs to show, aggregation functions, targets)
- **Dimensions** (grouping, sorting, drill-down paths)
- **Filters** (default filter presets, locked filters)
- **Visualization** (chart type, colors, layout)
- **Date range** (default period, fiscal year alignment)
- **Scheduling** (delivery frequency, recipients, format)
- **Branding** (logo, header/footer, color scheme — tokenized)
- **Permissions** (who can view/export/schedule this report)

Enforced values at a higher scope **lock** the field — lower scopes cannot override (same as `org_enforced` in preference cascade).

### 1.3 Relationship to Existing Report Infrastructure

| Existing Component | Disposition |
|---|---|
| `src/lib/reports/report-templates.ts` (57 templates) | **Subsumed** — all 57 migrate into the new catalog with enhanced metadata |
| `src/lib/reports/types.ts` (`ReportTemplateDefinition`) | **Extended** — new type adds department, team, cascade, scheduling fields |
| `src/lib/schemas/reportDefinition.ts` | **Retained** — becomes the instance management UI (installed reports) |
| `src/lib/schemas/core/dashboard.ts` | **Retained** — dashboards consume report template outputs as widgets |
| `src/app/api/reports/generate/route.ts` | **Enhanced** — resolves cascade before execution |
| `src/app/api/reports/schedules/route.ts` | **Enhanced** — schedule config inherits from cascade |
| `src/app/api/reports/export/route.ts` | **Enhanced** — export branding from cascade |
| `src/app/api/reports/subscriptions/route.ts` | **Retained** — subscriptions reference installed instances |
| `src/app/(app)/analytics/reports/page.tsx` | **Enhanced** — gains template library browser |
| `src/app/(app)/analytics/reports/builder/page.tsx` | **Retained** — custom report builder for `custom` category |
| `src/app/(app)/analytics/reports/ai/page.tsx` | **Retained** — AI report generation |

### 1.4 White-Label Ready

All branding resolves via design tokens and tenant-scoped asset URLs. Report headers, footers, and cover pages use `{{org.logo}}`, `{{org.name}}`, `{{org.colors.primary}}` merge fields that resolve at render time from the organization record and theme configuration.

---

## 2. Data Model

### 2.1 Database Tables

```sql
-- System-shipped report template definitions (read-only seed data)
CREATE TABLE report_template_definitions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  catalog_number  INTEGER UNIQUE NOT NULL,
  slug            TEXT UNIQUE NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  long_description TEXT,
  department      TEXT NOT NULL,
  team            TEXT NOT NULL,
  category        TEXT NOT NULL,
  subcategory     TEXT,
  tags            TEXT[] DEFAULT '{}',
  icon            TEXT NOT NULL,
  chart_type      TEXT NOT NULL DEFAULT 'bar',
  data_source     TEXT NOT NULL,
  metrics         JSONB NOT NULL DEFAULT '[]',
  dimensions      JSONB NOT NULL DEFAULT '[]',
  filters         JSONB DEFAULT '[]',
  targets         JSONB DEFAULT '[]',
  default_period  TEXT DEFAULT 'month',
  output_formats  TEXT[] DEFAULT '{pdf,csv,xlsx}',
  schedule_config JSONB DEFAULT '{}',
  branding_config JSONB DEFAULT '{}',
  is_active       BOOLEAN DEFAULT true,
  version         INTEGER DEFAULT 1,
  industry_relevance TEXT[] DEFAULT '{all}',
  compliance_relevance TEXT[] DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Installed/customized report templates (org/dept/team/individual overrides)
CREATE TABLE report_template_instances (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id     UUID NOT NULL REFERENCES report_template_definitions(id),
  organization_id   UUID NOT NULL REFERENCES organizations(id),
  scope             TEXT NOT NULL CHECK (scope IN ('organization', 'department', 'team', 'individual')),
  scope_id          UUID,
  name_override     TEXT,
  metrics_overrides JSONB DEFAULT '{}',
  dimensions_overrides JSONB DEFAULT '{}',
  filters_overrides JSONB DEFAULT '{}',
  targets_overrides JSONB DEFAULT '{}',
  chart_type_override TEXT,
  period_override   TEXT,
  schedule_overrides JSONB DEFAULT '{}',
  branding_overrides JSONB DEFAULT '{}',
  locked_fields     TEXT[] DEFAULT '{}',
  is_active         BOOLEAN DEFAULT true,
  is_default        BOOLEAN DEFAULT false,
  is_favorited      BOOLEAN DEFAULT false,
  installed_by      UUID REFERENCES auth.users(id),
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now(),
  UNIQUE(definition_id, organization_id, scope, scope_id)
);

-- Generated report snapshots from templates
CREATE TABLE report_template_outputs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id       UUID NOT NULL REFERENCES report_template_instances(id),
  definition_id     UUID NOT NULL REFERENCES report_template_definitions(id),
  organization_id   UUID NOT NULL REFERENCES organizations(id),
  created_by        UUID NOT NULL REFERENCES auth.users(id),
  title             TEXT NOT NULL,
  resolved_config   JSONB NOT NULL,
  result_data       JSONB NOT NULL,
  result_meta       JSONB NOT NULL,
  output_format     TEXT NOT NULL DEFAULT 'json',
  file_url          TEXT,
  file_size         INTEGER,
  row_count         INTEGER DEFAULT 0,
  parameters        JSONB DEFAULT '{}',
  status            TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'archived')),
  error_message     TEXT,
  created_at        TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX idx_rti_org_scope ON report_template_instances(organization_id, scope);
CREATE INDEX idx_rti_definition ON report_template_instances(definition_id);
CREATE INDEX idx_rto_entity ON report_template_outputs(organization_id, definition_id);
CREATE INDEX idx_rto_instance ON report_template_outputs(instance_id);
CREATE INDEX idx_rto_created ON report_template_outputs(created_at DESC);

-- RLS policies
ALTER TABLE report_template_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_template_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_template_outputs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rtd_read" ON report_template_definitions
  FOR SELECT USING (true);

CREATE POLICY "rti_read" ON report_template_instances
  FOR SELECT USING (organization_id = (SELECT organization_id FROM user_roles WHERE user_id = auth.uid() LIMIT 1));

CREATE POLICY "rti_write" ON report_template_instances
  FOR ALL USING (
    organization_id = (SELECT organization_id FROM user_roles WHERE user_id = auth.uid() LIMIT 1)
    AND has_min_role_level(50)
  );

CREATE POLICY "rto_read" ON report_template_outputs
  FOR SELECT USING (organization_id = (SELECT organization_id FROM user_roles WHERE user_id = auth.uid() LIMIT 1));

CREATE POLICY "rto_write" ON report_template_outputs
  FOR ALL USING (
    organization_id = (SELECT organization_id FROM user_roles WHERE user_id = auth.uid() LIMIT 1)
    AND (created_by = auth.uid() OR has_min_role_level(70))
  );
```

---

## 3. TypeScript Architecture

### 3.1 File Structure

```
src/lib/report-templates/
├── catalog/
│   ├── report-registry.ts            # ReportTemplateDefinition type (SSOT)
│   ├── index.ts                      # Aggregation + lookup/filter/search
│   ├── report-renderer.ts            # Definition → executed report bridge
│   ├── report-bridge.ts              # Install/customize/fork/schedule
│   └── templates/
│       ├── productions.ts            # Production department reports
│       ├── finance.ts                # Finance department reports
│       ├── people.ts                 # People/HR department reports
│       ├── business.ts               # CRM/Sales department reports
│       ├── operations.ts             # Operations department reports
│       ├── assets.ts                 # Asset management reports
│       ├── compliance.ts             # Compliance/Legal reports
│       ├── core.ts                   # Core/General reports
│       ├── network.ts                # Network/Community reports
│       ├── procurement.ts            # Procurement reports
│       ├── analytics.ts              # Analytics/BI meta-reports
│       └── support.ts               # Support/Service reports
├── cascade/
│   ├── resolver.ts                   # Multi-level cascade resolution service
│   └── types.ts                      # Cascade scope types
├── renderer/
│   ├── chart-renderer.ts             # Render resolved report to chart config
│   ├── table-renderer.ts             # Render resolved report to table data
│   ├── export-renderer.ts            # Render to PDF/CSV/XLSX
│   └── metric-resolver.ts            # Aggregate raw data per metric config
├── hooks/
│   ├── use-report-templates.ts       # Browse/filter catalog
│   ├── use-report-instance.ts        # CRUD for installed instances
│   └── use-report-output.ts          # Generate/manage outputs
└── index.ts                          # Barrel export
```

### 3.2 Report Template Registry Type (SSOT)

```typescript
// src/lib/report-templates/catalog/report-registry.ts

export type ReportDepartment =
  | 'productions' | 'finance' | 'people' | 'business'
  | 'operations' | 'assets' | 'compliance' | 'core'
  | 'network' | 'procurement' | 'analytics' | 'support';

export type ReportCategory =
  | 'financial' | 'utilization' | 'sales' | 'project'
  | 'people' | 'operations' | 'compliance' | 'executive'
  | 'custom' | 'production' | 'asset' | 'procurement'
  | 'support' | 'network' | 'marketing';

export type ReportChartType =
  | 'bar' | 'horizontal-bar' | 'line' | 'area' | 'stacked-area'
  | 'pie' | 'donut' | 'scatter' | 'radar' | 'funnel'
  | 'table' | 'kpi' | 'heatmap' | 'gauge' | 'treemap'
  | 'waterfall' | 'combo';

export type AggregationFunction = 'sum' | 'avg' | 'count' | 'min' | 'max' | 'median' | 'distinct_count';

export type ReportPeriod = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'custom' | 'fiscal_quarter' | 'fiscal_year';

export type OutputFormat = 'pdf' | 'csv' | 'xlsx' | 'json' | 'html';

export type ReadinessStatus = 'ready' | 'needs_customization' | 'framework_only';

export interface ReportMetric {
  key: string;
  label: string;
  field: string;
  aggregation: AggregationFunction;
  format?: 'currency' | 'percentage' | 'number' | 'hours' | 'days' | 'count';
  color?: string;
  description?: string;
}

export interface ReportDimension {
  key: string;
  label: string;
  field: string;
  groupBy?: boolean;
  sortDirection?: 'asc' | 'desc';
  drillDown?: string;
}

export interface ReportFilter {
  field: string;
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'between' | 'like';
  value: unknown;
  label?: string;
  userConfigurable?: boolean;
}

export interface ReportTarget {
  metricKey: string;
  value: number;
  label?: string;
  color?: string;
}

export interface ScheduleConfig {
  defaultFrequency?: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  defaultFormat?: OutputFormat;
  defaultRecipientRoles?: string[];
}

export interface ReportTemplateDefinition {
  id: string;
  catalogNumber: number;
  slug: string;
  name: string;
  description: string;
  longDescription?: string;
  department: ReportDepartment;
  team: string;
  category: ReportCategory;
  subcategory?: string;
  tags: string[];
  icon: string;
  readinessStatus: ReadinessStatus;
  chartType: ReportChartType;
  dataSource: string;
  metrics: ReportMetric[];
  dimensions: ReportDimension[];
  filters?: ReportFilter[];
  targets?: ReportTarget[];
  defaultPeriod: ReportPeriod;
  outputFormats: OutputFormat[];
  scheduleConfig?: ScheduleConfig;
  entityBindings?: string[];
  industryRelevance: string[];
  complianceRelevance?: string[];
  estimatedComplexity: 'simple' | 'moderate' | 'complex';
}
```

### 3.3 Cascade Resolver

```typescript
// src/lib/report-templates/cascade/resolver.ts

export interface ReportCascadeContext {
  organizationId: string;
  departmentId?: string;
  teamId?: string;
  userId: string;
}

export interface ResolvedReportTemplate {
  definitionId: string;
  name: string;
  chartType: ReportChartType;
  metrics: ReportMetric[];
  dimensions: ReportDimension[];
  filters: ReportFilter[];
  targets: ReportTarget[];
  defaultPeriod: ReportPeriod;
  scheduleConfig: ScheduleConfig;
  brandingConfig: Record<string, unknown>;
  lockedFields: string[];
  sourceMap: Record<string, string>;  // field → scope that provided the value
}

// Resolution: walk from individual → team → department → organization → system
// First non-null value wins, unless a higher scope has locked the field
```

---

## 4. Complete Report Template Catalog

### 4.1 Productions Department (22 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 1 | Productions by Status | production | Production Mgmt | donut | productions | all |
| 2 | Production Revenue by Month | financial | Production Mgmt | bar | invoices | all |
| 3 | Production Revenue by Client | financial | Production Mgmt | horizontal-bar | invoices | all |
| 4 | Event Attendance Trend | production | Event Ops | line | registrations | live_events |
| 5 | Event ROI Analysis | financial | Production Mgmt | combo | events + budgets | live_events |
| 6 | Venue Performance Scorecard | production | Venue Mgmt | table | venues | live_events |
| 7 | Venue Utilization Rate | utilization | Venue Mgmt | bar | venue_bookings | live_events |
| 8 | Show Cost vs Budget | financial | Finance | bar | budgets | live_events |
| 9 | Crew Hours by Production | utilization | Crew Mgmt | horizontal-bar | time_entries | live_events |
| 10 | Crew Cost by Department | financial | Crew Mgmt | donut | time_entries | live_events |
| 11 | Incident Report Summary | operations | Safety | bar | incident_reports | all |
| 12 | Safety Compliance Score | compliance | Safety | gauge | inspections | all |
| 13 | Sponsor Deliverable Fulfillment | production | Partnerships | table | sponsor_deliverables | live_events |
| 14 | Ticket Sales by Event | sales | Box Office | bar | ticket_sales | live_events |
| 15 | Ticket Revenue by Type | financial | Box Office | donut | ticket_sales | live_events |
| 16 | Production Phase Timeline | production | Production Mgmt | table | events | all |
| 17 | Post-Mortem Insights | production | Production Mgmt | table | project_post_mortems | all |
| 18 | Advancing Status Tracker | production | Advancing | table | advancing_items | live_events |
| 19 | Catering Cost per Head | financial | Hospitality | line | hospitality_requests | live_events |
| 20 | Credential Issuance Summary | production | Security | donut | credentials | live_events |
| 21 | Weather Impact Analysis | operations | Operations | table | weather_events | live_events |
| 22 | Daily Production Report Rollup | production | Production Mgmt | table | daily_reports | live_events, film |

### 4.2 Finance Department (28 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 23 | Revenue by Month | financial | Financial Reporting | bar | invoices | all |
| 24 | Revenue by Client | financial | Financial Reporting | horizontal-bar | invoices | all |
| 25 | Revenue by Service Type | financial | Financial Reporting | donut | invoice_line_items | all |
| 26 | Profit & Loss Statement | financial | Financial Reporting | stacked-area | financial_summary | all |
| 27 | Cash Flow Analysis | financial | Treasury | area | payments | all |
| 28 | Accounts Receivable Aging | financial | Collections | bar | invoices | all |
| 29 | Accounts Payable Aging | financial | Accounts Payable | bar | expenses | all |
| 30 | Budget vs Actual | financial | Budget Mgmt | bar | budgets | all |
| 31 | Expenses by Category | financial | Expense Mgmt | donut | expenses | all |
| 32 | Profitability by Project | financial | Financial Reporting | horizontal-bar | project_profitability | all |
| 33 | Recurring Revenue (MRR) | financial | Financial Planning | line | recurring_invoices | all |
| 34 | Average Project Value | financial | Financial Reporting | line | projects | all |
| 35 | Vendor Spend Analysis | financial | Accounts Payable | horizontal-bar | purchase_orders | all |
| 36 | Invoice Collection Rate | financial | Collections | donut | invoices | all |
| 37 | Revenue Forecast | financial | Financial Planning | area | revenue_forecast | all |
| 38 | Gross Margin by Client | financial | Financial Reporting | horizontal-bar | project_profitability | all |
| 39 | Payroll Cost Summary | financial | Payroll | bar | payroll_runs | all |
| 40 | Payroll Cost by Department | financial | Payroll | donut | payroll_runs | all |
| 41 | Tax Liability Summary | financial | Tax & Compliance | table | tax_calculations | all |
| 42 | Per Diem Expense Report | financial | Travel & Expense | bar | per_diem_calculations | live_events |
| 43 | Currency Exposure Report | financial | Treasury | donut | multi_currency_transactions | all |
| 44 | Revenue Recognition Schedule | financial | Financial Reporting | table | revenue_recognitions | all |
| 45 | Budget Burn Rate | financial | Budget Mgmt | line | budget_line_items | all |
| 46 | Outstanding PO Report | financial | Accounts Payable | table | purchase_orders | all |
| 47 | Commission Report | financial | Payroll | table | commissions | all |
| 48 | Financial Period Close Status | financial | Financial Reporting | table | fiscal_periods | all |
| 49 | Bank Reconciliation Summary | financial | Treasury | table | bank_reconciliations | all |
| 50 | Expense Policy Violations | compliance | Expense Mgmt | bar | expenses | all |

### 4.3 People / HR Department (22 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 51 | Billable Utilization | utilization | Resource Mgmt | bar | time_entries | all |
| 52 | Utilization by Team | utilization | Resource Mgmt | bar | time_entries | all |
| 53 | Utilization Trend | utilization | Resource Mgmt | line | time_entries | all |
| 54 | Hours by Project | utilization | Resource Mgmt | horizontal-bar | time_entries | all |
| 55 | Hours by Client | utilization | Resource Mgmt | horizontal-bar | time_entries | all |
| 56 | Overtime Analysis | utilization | Scheduling | bar | time_entries | all |
| 57 | Capacity Forecast | utilization | Resource Mgmt | area | capacity_plans | all |
| 58 | Timesheet Compliance | people | Scheduling | gauge | timesheets | all |
| 59 | Headcount by Department | people | HR Admin | bar | people | all |
| 60 | Headcount Trend | people | HR Admin | line | people | all |
| 61 | Diversity & Inclusion | people | HR Admin | donut | people | all |
| 62 | Leave Balance Summary | people | Leave Mgmt | table | leave_balances | all |
| 63 | Leave Usage by Type | people | Leave Mgmt | donut | leave_requests | all |
| 64 | Absenteeism Rate | people | Leave Mgmt | line | leave_requests | all |
| 65 | Time to Fill (Recruitment) | people | Recruitment | line | candidates | all |
| 66 | Cost per Hire | people | Recruitment | line | candidates | all |
| 67 | Performance Distribution | people | Performance | bar | performance_reviews | all |
| 68 | Training Completion Rate | people | Learning & Dev | bar | training_courses | all |
| 69 | Turnover Rate | people | HR Admin | line | people | all |
| 70 | Certification Expiry Tracker | compliance | Compliance | table | certifications | all |
| 71 | Crew Gig Rating Summary | people | Crew Mgmt | bar | crew_gig_ratings | live_events |
| 72 | Freelancer Availability | utilization | Crew Mgmt | heatmap | freelancer_availability | live_events |

### 4.4 Business / CRM Department (24 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 73 | Pipeline by Stage | sales | Sales Pipeline | funnel | deals | all |
| 74 | Pipeline Value Trend | sales | Sales Pipeline | area | deals | all |
| 75 | Win Rate by Rep | sales | Sales Pipeline | bar | deals | all |
| 76 | Win Rate Trend | sales | Sales Pipeline | line | deals | all |
| 77 | Deal Velocity | sales | Sales Pipeline | bar | deals | all |
| 78 | Average Deal Size | sales | Sales Pipeline | line | deals | all |
| 79 | Deals by Source | sales | Marketing | donut | deals | all |
| 80 | Lead Conversion Funnel | sales | Marketing | funnel | leads | all |
| 81 | Lead Score Distribution | sales | Sales Pipeline | bar | leads | all |
| 82 | Sales Forecast | sales | Sales Pipeline | area | deals | all |
| 83 | Sales Activity Log | sales | Sales Pipeline | table | activities | all |
| 84 | Client Revenue Concentration | financial | Account Mgmt | donut | invoices | all |
| 85 | Client Lifetime Value | sales | Account Mgmt | horizontal-bar | companies | all |
| 86 | Client Retention Rate | sales | Account Mgmt | line | companies | all |
| 87 | Churn Risk Report | sales | Account Mgmt | table | companies | all |
| 88 | NPS / CSAT Trend | sales | Client Success | line | surveys | all |
| 89 | Campaign Performance | marketing | Marketing | bar | campaigns | all |
| 90 | Campaign ROI | marketing | Marketing | horizontal-bar | campaigns | all |
| 91 | Email Open/Click Rates | marketing | Marketing | line | email_sequences | all |
| 92 | Landing Page Conversion | marketing | Marketing | bar | landing_pages | all |
| 93 | Quote-to-Close Ratio | sales | Sales Pipeline | gauge | quotes | all |
| 94 | Proposal Win Rate | sales | Sales Pipeline | donut | proposals | all |
| 95 | Contract Renewal Pipeline | sales | Account Mgmt | table | contracts | all |
| 96 | Referral Source Analysis | marketing | Marketing | donut | leads | all |

### 4.5 Operations Department (18 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 97 | Work Order Status | operations | Maintenance | donut | work_orders | all |
| 98 | Work Order Completion Time | operations | Maintenance | bar | work_orders | all |
| 99 | Shipment Status | operations | Logistics | donut | shipments | all |
| 100 | Shipment On-Time Rate | operations | Logistics | line | shipments | all |
| 101 | Vehicle Utilization | utilization | Fleet Mgmt | bar | vehicles | all |
| 102 | Travel Cost by Event | financial | Travel | bar | travel_requests | live_events |
| 103 | Accommodation Occupancy | utilization | Travel | heatmap | accommodations | live_events |
| 104 | Resource Booking Utilization | utilization | Resource Mgmt | bar | resource_bookings | all |
| 105 | Resource Conflict Rate | operations | Resource Mgmt | line | resource_bookings | all |
| 106 | Daily Operations Summary | operations | Site Mgmt | table | daily_reports | all |
| 107 | Warehouse Inventory Levels | operations | Logistics | bar | inventory_levels | all |
| 108 | Delivery Performance | operations | Logistics | gauge | shipments | all |
| 109 | Vendor On-Time Delivery | operations | Procurement | bar | purchase_orders | all |
| 110 | Facility Maintenance Backlog | operations | Maintenance | bar | work_orders | all |
| 111 | Energy/Utility Cost | financial | Facilities | line | utility_costs | all |
| 112 | Parking/Access Utilization | operations | Venue Mgmt | bar | access_logs | live_events |
| 113 | Catering Waste Report | operations | Hospitality | bar | catering_orders | live_events |
| 114 | Ground Transport Efficiency | operations | Travel | table | transport_schedules | live_events |

### 4.6 Assets Department (16 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 115 | Asset Utilization Rate | asset | Inventory | bar | assets | all |
| 116 | Asset Utilization by Category | asset | Inventory | donut | assets | all |
| 117 | Asset Value by Category | financial | Finance | donut | assets | all |
| 118 | Depreciation Schedule | financial | Finance | table | asset_depreciation | all |
| 119 | Maintenance Cost by Asset | financial | Maintenance | horizontal-bar | maintenance_records | all |
| 120 | Maintenance Frequency | asset | Maintenance | bar | maintenance_records | all |
| 121 | Overdue Checkouts | asset | Inventory | table | asset_reservations | all |
| 122 | Equipment ROI | financial | Finance | horizontal-bar | assets | all |
| 123 | Kit Assembly Status | asset | Inventory | donut | asset_kits | all |
| 124 | Rental Revenue Report | financial | Rental | bar | asset_reservations | all |
| 125 | Damage/Loss Report | asset | Claims | table | damage_reports | all |
| 126 | Warranty Coverage Status | asset | Maintenance | donut | assets | all |
| 127 | Inventory Accuracy | asset | Inventory | gauge | cycle_counts | all |
| 128 | Asset Lifecycle Analysis | asset | Finance | line | assets | all |
| 129 | Equipment Checkout Frequency | asset | Inventory | bar | asset_reservations | all |
| 130 | Consumable Usage Rate | asset | Inventory | line | consumable_usage | all |

### 4.7 Compliance / Legal Department (14 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 131 | Compliance Audit Score | compliance | Compliance | gauge | audits | all |
| 132 | Open Compliance Issues | compliance | Compliance | bar | compliance_issues | all |
| 133 | Insurance Coverage Summary | compliance | Risk Mgmt | table | certificates_of_insurance | all |
| 134 | Insurance Expiry Tracker | compliance | Risk Mgmt | table | certificates_of_insurance | all |
| 135 | Permit Status Dashboard | compliance | Permitting | donut | permits | live_events |
| 136 | Contract Expiry Report | compliance | Legal | table | contracts | all |
| 137 | Data Privacy Compliance | compliance | Privacy | gauge | privacy_audits | all |
| 138 | Incident Severity Trend | compliance | Safety | line | incident_reports | all |
| 139 | Safety Inspection Results | compliance | Safety | bar | inspections | all |
| 140 | Policy Acknowledgment Rate | compliance | HR/Legal | gauge | policy_acknowledgments | all |
| 141 | Audit Trail Report | compliance | Compliance | table | audit_logs | all |
| 142 | Risk Register Summary | compliance | Risk Mgmt | heatmap | risk_register | all |
| 143 | OSHA Recordable Rate | compliance | Safety | line | incident_reports | all |
| 144 | Vendor Compliance Score | compliance | Vendor Mgmt | bar | vendor_compliance | all |

### 4.8 Core / General Department (14 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 145 | Task Completion Rate | project | Task Mgmt | gauge | tasks | all |
| 146 | Task Status Distribution | project | Task Mgmt | donut | tasks | all |
| 147 | Tasks by Assignee | project | Task Mgmt | horizontal-bar | tasks | all |
| 148 | Overdue Task Report | project | Task Mgmt | table | tasks | all |
| 149 | Project Status Summary | project | Project Mgmt | table | projects | all |
| 150 | Project Health Dashboard | project | Project Mgmt | table | projects | all |
| 151 | Project Timeline Adherence | project | Project Mgmt | bar | projects | all |
| 152 | Milestone Completion Rate | project | Project Mgmt | gauge | milestones | all |
| 153 | Sprint Velocity | project | Task Mgmt | line | sprints | all |
| 154 | Workflow Execution Summary | operations | Automation | bar | workflow_runs | all |
| 155 | Workflow Success Rate | operations | Automation | line | workflow_runs | all |
| 156 | Document Activity Report | operations | Documents | table | documents | all |
| 157 | Notification Delivery Rate | operations | Platform | gauge | notifications | all |
| 158 | System Usage Analytics | operations | Platform | line | user_sessions | all |

### 4.9 Network / Community Department (8 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 159 | Community Growth | network | Community | line | members | all |
| 160 | Engagement Rate | network | Community | line | activities | all |
| 161 | Discussion Activity | network | Community | bar | discussions | all |
| 162 | Marketplace Listing Performance | network | Marketplace | table | marketplace_listings | all |
| 163 | Event Registration Trend | network | Events | line | registrations | all |
| 164 | Attendee Demographics | network | Events | donut | registrations | live_events |
| 165 | Networking Match Success | network | Community | gauge | networking_matches | all |
| 166 | Member Retention Rate | network | Community | line | members | all |

### 4.10 Procurement Department (10 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 167 | PO Volume by Month | procurement | Purchasing | bar | purchase_orders | all |
| 168 | PO Approval Cycle Time | procurement | Purchasing | line | purchase_orders | all |
| 169 | Vendor Scorecard | procurement | Vendor Mgmt | table | vendor_evaluations | all |
| 170 | Vendor Spend Concentration | procurement | Vendor Mgmt | donut | purchase_orders | all |
| 171 | Savings vs Budget | financial | Sourcing | bar | purchase_orders | all |
| 172 | RFQ Response Rate | procurement | Sourcing | gauge | rfq_responses | all |
| 173 | Goods Receipt Accuracy | procurement | Quality | gauge | goods_receipts | all |
| 174 | Vendor Onboarding Pipeline | procurement | Vendor Mgmt | funnel | vendor_onboarding | all |
| 175 | Price Variance Report | procurement | Sourcing | table | purchase_order_items | all |
| 176 | Procurement Cycle Time | procurement | Purchasing | line | purchase_orders | all |

### 4.11 Analytics / BI Department (12 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 177 | Executive Summary Dashboard | executive | Executive | kpi | multi-source | all |
| 178 | KPI Scorecard | executive | Executive | table | kpi_values | all |
| 179 | Quarterly Business Review | executive | Account Mgmt | table | multi-source | all |
| 180 | Year-End Summary | executive | Executive | kpi | multi-source | all |
| 181 | Department Performance Comparison | executive | Executive | radar | multi-source | all |
| 182 | Trend Anomaly Report | executive | BI | table | anomaly_detections | all |
| 183 | Predictive Revenue Model | executive | BI | area | forecast_scenarios | all |
| 184 | Scenario Comparison | executive | BI | combo | forecast_scenarios | all |
| 185 | Custom Report Builder Output | custom | BI | table | dynamic | all |
| 186 | AI-Generated Insight Report | executive | BI | kpi | ai_insights | all |
| 187 | Cross-Module Correlation | executive | BI | scatter | multi-source | all |
| 188 | Data Quality Score | operations | BI | gauge | data_quality_checks | all |

### 4.12 Support / Service Department (9 reports)

| # | Report | Category | Team | Chart | Data Source | Industry |
|---|--------|----------|------|-------|-------------|----------|
| 189 | Ticket Volume Trend | support | Support | line | support_tickets | all |
| 190 | Ticket Resolution Time | support | Support | bar | support_tickets | all |
| 191 | Tickets by Category | support | Support | donut | support_tickets | all |
| 192 | Tickets by Priority | support | Support | bar | support_tickets | all |
| 193 | SLA Compliance Rate | support | Service Mgmt | gauge | support_tickets | all |
| 194 | First Response Time | support | Support | line | support_tickets | all |
| 195 | Agent Performance | support | Support | table | support_tickets | all |
| 196 | Customer Satisfaction (CSAT) | support | Quality | line | surveys | all |
| 197 | Escalation Rate | support | Support | line | support_tickets | all |

**Total: 197 report templates across 12 departments**

---

## 5. Migration from Existing Report Templates

### 5.1 Existing → New Catalog Mapping

All 57 existing templates in `src/lib/reports/report-templates.ts` map into the new catalog:

| Existing ID | Existing Category | New Catalog # | New Department |
|---|---|---|---|
| `revenue-by-month` | financial | 23 | finance |
| `revenue-by-client` | financial | 24 | finance |
| `revenue-by-service` | financial | 25 | finance |
| `profit-loss` | financial | 26 | finance |
| `cash-flow` | financial | 27 | finance |
| `ar-aging` | financial | 28 | finance |
| `ap-aging` | financial | 29 | finance |
| `budget-vs-actual` | financial | 30 | finance |
| `expense-by-category` | financial | 31 | finance |
| `profitability-by-project` | financial | 32 | finance |
| `recurring-revenue` | financial | 33 | finance |
| `average-project-value` | financial | 34 | finance |
| `vendor-spend` | financial | 35 | finance |
| `invoice-collection-rate` | financial | 36 | finance |
| `revenue-forecast` | financial | 37 | finance |
| `billable-utilization` | utilization | 51 | people |
| `utilization-by-team` | utilization | 52 | people |
| `utilization-trend` | utilization | 53 | people |
| `hours-by-project` | utilization | 54 | people |
| `hours-by-client` | utilization | 55 | people |
| `overtime-analysis` | utilization | 56 | people |
| `capacity-forecast` | utilization | 57 | people |
| `timesheet-compliance` | utilization | 58 | people |
| `non-billable-breakdown` | utilization | (merged into 51) | people |
| `resource-allocation` | utilization | (merged into 57) | people |
| `pipeline-by-stage` | sales | 73 | business |
| `pipeline-value-trend` | sales | 74 | business |
| `win-rate-by-rep` | sales | 75 | business |
| `win-rate-trend` | sales | 76 | business |
| `deal-velocity` | sales | 77 | business |
| `average-deal-size` | sales | 78 | business |
| `deals-by-source` | sales | 79 | business |
| `lead-conversion-funnel` | sales | 80 | business |
| `sales-forecast` | sales | 82 | business |
| `task-completion-rate` | project | 145 | core |
| `task-status-distribution` | project | 146 | core |
| `tasks-by-assignee` | project | 147 | core |
| `overdue-tasks` | project | 148 | core |
| `project-status-summary` | project | 149 | core |
| `project-health-dashboard` | project | 150 | core |
| `project-timeline-adherence` | project | 151 | core |
| `milestone-completion` | project | 152 | core |
| `sprint-velocity` | project | 153 | core |
| `headcount-by-department` | people | 59 | people |
| `headcount-trend` | people | 60 | people |
| `diversity-inclusion` | people | 61 | people |
| `leave-balance` | people | 62 | people |
| `leave-by-type` | people | 63 | people |
| `absenteeism-rate` | people | 64 | people |
| `time-to-fill` | people | 65 | people |
| `cost-per-hire` | people | 66 | people |
| `performance-distribution` | people | 67 | people |
| `training-completion` | people | 68 | people |
| `turnover-rate` | people | 69 | people |
| `production-count-by-status` | operations | 1 | productions |
| `incident-trend` | operations | 11 | productions |
| `asset-utilization` | operations | 115 | assets |
| `venue-performance` | operations | 6 | productions |
| `work-order-status` | operations | 97 | operations |
| `logistics-shipment-status` | operations | 99 | operations |
| `daily-report-summary` | operations | 22 | productions |

### 5.2 Breaking Changes

The migration is **non-breaking**:
1. Existing `src/lib/reports/report-templates.ts` remains functional during transition
2. New catalog adds `catalogNumber`, `department`, `team`, `industryRelevance` fields
3. `src/app/api/reports/generate/route.ts` gains cascade resolution as an enhancement
4. Existing `report_definitions` DB table continues to work — new tables are additive

---

## 6. Industry & Department Trend Analysis

### 6.1 Reports Added Based on Industry Trends

The following **140 new reports** (197 total − 57 existing) were identified through analysis of:

**Live Events & Entertainment Industry:**
- Event ROI Analysis, Venue Utilization Rate, Crew Hours/Cost by Production, Sponsor Deliverable Fulfillment, Ticket Sales/Revenue, Advancing Status, Catering Cost per Head, Credential Issuance, Weather Impact, Per Diem Expense, Accommodation Occupancy, Parking/Access Utilization, Catering Waste, Ground Transport Efficiency, Crew Gig Rating, Freelancer Availability

**Financial Management Best Practices:**
- Gross Margin by Client, Payroll Cost Summary/by Department, Tax Liability, Currency Exposure, Revenue Recognition Schedule, Budget Burn Rate, Outstanding PO, Commission, Financial Period Close Status, Bank Reconciliation, Expense Policy Violations

**HR/People Analytics Trends:**
- Certification Expiry Tracker, Leave Usage by Type, Absenteeism Rate (enhanced), Diversity & Inclusion (enhanced)

**Sales/CRM Intelligence:**
- Lead Score Distribution, Client Lifetime Value, Client Retention Rate, Churn Risk, NPS/CSAT Trend, Campaign Performance/ROI, Email Open/Click Rates, Landing Page Conversion, Quote-to-Close Ratio, Proposal Win Rate, Contract Renewal Pipeline, Referral Source Analysis

**Operations Excellence:**
- Work Order Completion Time, Shipment On-Time Rate, Vehicle Utilization, Resource Conflict Rate, Vendor On-Time Delivery, Facility Maintenance Backlog, Energy/Utility Cost, Delivery Performance

**Asset Management:**
- Equipment ROI, Kit Assembly Status, Rental Revenue, Warranty Coverage, Inventory Accuracy, Asset Lifecycle Analysis, Equipment Checkout Frequency, Consumable Usage Rate

**Compliance & Governance:**
- Insurance Coverage/Expiry, Permit Status, Contract Expiry, Data Privacy Compliance, Policy Acknowledgment Rate, Audit Trail, Risk Register, OSHA Recordable Rate, Vendor Compliance Score

**Executive/BI:**
- Executive Summary Dashboard, KPI Scorecard, QBR, Year-End Summary, Department Performance Comparison, Trend Anomaly, Predictive Revenue Model, Scenario Comparison, Cross-Module Correlation, Data Quality Score

**Procurement:**
- PO Volume/Approval Cycle Time, Vendor Scorecard/Spend Concentration, Savings vs Budget, RFQ Response Rate, Goods Receipt Accuracy, Vendor Onboarding Pipeline, Price Variance, Procurement Cycle Time

**Support/Service:**
- Ticket Volume/Resolution/Category/Priority, SLA Compliance, First Response Time, Agent Performance, CSAT, Escalation Rate

**Community/Network:**
- Community Growth, Engagement Rate, Discussion Activity, Marketplace Performance, Registration Trend, Attendee Demographics, Networking Match Success, Member Retention

---

## 7. API Routes

```
src/app/api/report-templates/
├── catalog/
│   └── route.ts                      # GET — browse system catalog (definitions)
├── instances/
│   ├── route.ts                      # GET (list installed) / POST (install/customize)
│   └── [id]/
│       ├── route.ts                  # GET / PATCH / DELETE
│       ├── resolve/
│       │   └── route.ts             # GET — resolve cascade for this instance
│       └── fork/
│           └── route.ts             # POST — fork as custom report
├── execute/
│   └── route.ts                      # POST — execute report from template + params
├── outputs/
│   ├── route.ts                      # GET (list generated reports)
│   └── [id]/
│       ├── route.ts                  # GET / DELETE
│       ├── export/
│       │   └── route.ts             # POST — export as PDF/CSV/XLSX
│       └── schedule/
│           └── route.ts             # POST — schedule recurring delivery
```

---

## 8. UI Components

### 8.1 Report Template Library Browser (Hub Page)

`src/app/(app)/analytics/reports/templates/page.tsx`

- Department filter sidebar (mirrors workflow catalog)
- Category filter chips
- Industry relevance filter
- Search across name/description/tags
- Grid/list view toggle
- Each card shows: icon, name, description, department badge, chart type preview, readiness badge
- "Install" / "Customize" / "Preview" / "Schedule" actions per card

### 8.2 Report Template Customizer

`src/components/report-templates/ReportCustomizer.tsx`

- Scope selector (org / department / team / individual)
- Metrics editor (add/remove/reorder metrics, change aggregations)
- Dimensions editor (change grouping, sorting, drill-down)
- Filter builder (add/remove filters, set defaults)
- Chart type selector with live preview
- Target/threshold configuration
- Schedule configuration (frequency, recipients, format)
- Lock toggle per field (admin only, for higher scopes)
- Live preview pane with sample data

### 8.3 Report Viewer

`src/components/report-templates/ReportViewer.tsx`

- Renders resolved report template with real data
- Date range picker
- Filter controls (from template's userConfigurable filters)
- Chart + table toggle
- Export button (PDF/CSV/XLSX)
- Schedule button
- Drill-down support (click dimension → filtered sub-report)
- Comparison mode (overlay two periods)

### 8.4 Schema Action Integration

Add `generateReport` row action to entity schemas where reports bind:

```typescript
{
  key: 'generate-report',
  label: 'Generate Report',
  icon: 'BarChart3',
  handler: {
    type: 'modal',
    component: 'ReportTemplateSelector',
    props: (record) => ({
      entityType: 'project',
      entityId: record.id,
      entityData: record,
    }),
  },
}
```

---

## 9. Implementation Phases

### Phase 1: Foundation (Migration + Types + Catalog)
1. Create database migration with 3 tables + RLS + indexes
2. Create `report-registry.ts` with `ReportTemplateDefinition` type
3. Create 12 department template files with all 197 definitions
4. Create `index.ts` with aggregation, lookup, filter, search utilities
5. Create `cascade/types.ts` and `cascade/resolver.ts`
6. Seed `report_template_definitions` table from catalog

### Phase 2: Backend (API + Services)
1. Create cascade resolution service
2. Create metric resolver service (data source → aggregated results)
3. Create chart/table/export renderers
4. Create all API routes (catalog, instances, execute, outputs)
5. Wire `requirePolicy` guards with RBAC
6. Migrate existing `report-templates.ts` consumers to new catalog

### Phase 3: Frontend (UI Components)
1. Create Report Template Library browser page
2. Create ReportCustomizer component
3. Create ReportViewer component
4. Create hooks (`use-report-templates`, `use-report-instance`, `use-report-output`)
5. Add "Generate Report" action to entity schemas
6. Wire into existing analytics navigation

### Phase 4: Scheduling + Export
1. Integrate with existing `report_schedules` table
2. PDF export with white-label branding
3. CSV/XLSX export with proper formatting
4. Email delivery integration
5. Dashboard widget integration (report template → dashboard widget)

### Phase 5: Migration + Polish
1. Migrate all consumers of `src/lib/reports/report-templates.ts` to new catalog
2. Delete old `src/lib/reports/report-templates.ts` (no backward-compat shims)
3. Update all imports to canonical locations
4. E2E test coverage for template library browser
5. Performance optimization (lazy loading, caching)

---

## 10. Existing Codebase Integration Points

### 10.1 Schemas That Should Bind to Report Templates

| Schema | Report Bindings |
|--------|----------------|
| `project.ts` | Project Status Summary, Project Health, Budget vs Actual, Profitability by Project, Hours by Project, Milestone Completion |
| `invoice.ts` | Revenue by Month/Client/Service, AR Aging, Invoice Collection Rate, Revenue Forecast |
| `budget.ts` | Budget vs Actual, Budget Burn Rate, Expense by Category |
| `deal.ts` | Pipeline by Stage, Pipeline Value Trend, Win Rate, Deal Velocity, Sales Forecast |
| `expense.ts` | Expenses by Category, AP Aging, Expense Policy Violations |
| `event.ts` (production) | Event ROI, Attendance Trend, Show Cost vs Budget, Crew Hours/Cost, Incident Summary |
| `asset.ts` | Asset Utilization, Depreciation Schedule, Maintenance Cost, Equipment ROI |
| `employee_profile.ts` | Headcount, Utilization, Performance Distribution, Turnover Rate |
| `venue.ts` | Venue Performance, Venue Utilization, Safety Compliance |
| `company.ts` | Revenue by Client, Client Lifetime Value, Client Retention, Churn Risk |
| `support_ticket.ts` | Ticket Volume, Resolution Time, SLA Compliance, Agent Performance |
| `purchase_order.ts` | PO Volume, Vendor Spend, Outstanding PO, Price Variance |
| `time_entry.ts` | Billable Utilization, Hours by Project/Client, Overtime Analysis |
| `payroll_run.ts` | Payroll Cost Summary, Payroll by Department |
| `campaign.ts` | Campaign Performance, Campaign ROI |
| `leave_request.ts` | Leave Usage by Type, Absenteeism Rate |
| `performance_review.ts` | Performance Distribution |
| `work_order.ts` | Work Order Status, Completion Time, Maintenance Backlog |
| `shipment.ts` | Shipment Status, On-Time Rate |
| `settlement.ts` | Show Cost vs Budget |

### 10.2 Analytics Pages Integration

| Page | Integration |
|---|---|
| `analytics/reports/page.tsx` | Add "Template Library" tab/button linking to browser |
| `analytics/reports/builder/page.tsx` | "Start from Template" option in builder |
| `analytics/reports/ai/page.tsx` | AI can reference template definitions for context |
| `analytics/dashboards/page.tsx` | Dashboard widgets can source from installed report templates |
| `analytics/utilization/page.tsx` | Link to utilization report templates |
| `analytics/sales-performance/page.tsx` | Link to sales report templates |
| `analytics/hiring/page.tsx` | Link to recruitment report templates |
| `analytics/predictive/page.tsx` | Link to forecast/scenario templates |
| `analytics/scenarios/page.tsx` | Scenario templates from analytics department |
| `analytics/scheduled/page.tsx` | Scheduled reports from installed templates |

### 10.3 Workflow Catalog Integration

The existing workflow plugins that generate reports should reference report templates:
- `#103 Automated Report Generation` → triggers report template execution
- `#104 Anomaly Detection Alerts` → references Trend Anomaly Report (#182)
- `#106 Utilization Reporting` → references Billable Utilization (#51)
- `#107 AI Report Builder` → references Custom Report Builder Output (#185)
- `#108 Sales Forecast Generation` → references Sales Forecast (#82)
- `#109 Hiring Analytics` → references Time to Fill (#65), Cost per Hire (#66)

---

## 11. Department-by-Department Justification

### Productions (22 reports)
The live events and entertainment industry requires specialized production reporting that generic BI tools don't cover: show cost tracking against budgets, crew labor analysis by department, venue performance scorecards, sponsor deliverable fulfillment, advancing status, and post-mortem insights. These reports are critical for production managers, producers, and finance controllers who need real-time visibility into event economics.

### Finance (28 reports)
Finance has the largest report count because financial reporting is the most regulated and standardized domain. Every organization needs P&L, cash flow, AR/AP aging, and budget variance. The live events vertical adds per diem tracking, multi-currency exposure, and commission reporting. Revenue recognition and financial period close reports support SOX-adjacent compliance.

### People/HR (22 reports)
Modern workforce analytics goes beyond headcount. Utilization reports (billable hours, capacity forecasting) are revenue-critical for service businesses. The live events vertical adds crew gig ratings and freelancer availability heatmaps. Compliance reports (certification expiry, training completion) are legally required in many jurisdictions.

### Business/CRM (24 reports)
Sales pipeline analytics, lead scoring, and campaign performance are table-stakes for any CRM. The additions (client lifetime value, churn risk, NPS/CSAT, referral analysis) reflect modern customer success practices. Marketing attribution and campaign ROI reports support data-driven budget allocation.

### Operations (18 reports)
Operations reporting covers logistics, maintenance, resource management, and facilities. The live events vertical adds travel cost analysis, accommodation occupancy, catering waste, and ground transport efficiency — all critical for touring productions and multi-venue operations.

### Assets (16 reports)
Asset-intensive businesses need utilization, depreciation, maintenance cost, and ROI reporting. Equipment rental revenue, warranty coverage, and consumable usage reports support asset lifecycle management decisions.

### Compliance (14 reports)
Compliance reporting is non-negotiable: insurance coverage, permit status, contract expiry, audit trails, and risk registers. The live events vertical adds OSHA recordable rates and safety inspection results. GDPR/privacy compliance reports support international operations.

### Core (14 reports)
Task and project management reports are universal. Sprint velocity, milestone completion, and workflow execution reports support agile and automation-driven teams.

### Network (8 reports)
Community and event registration analytics support engagement-driven business models. Member retention and networking match success reports are emerging metrics in community platforms.

### Procurement (10 reports)
Procurement reporting supports vendor management maturity: scorecards, spend concentration analysis, RFQ response rates, and price variance tracking. These reports are critical for organizations with significant vendor spend.

### Analytics/BI (12 reports)
Meta-reports that aggregate across modules: executive dashboards, KPI scorecards, QBR templates, and predictive models. These are the reports that C-suite and board members consume.

### Support (9 reports)
Standard service desk metrics: ticket volume, resolution time, SLA compliance, CSAT, and agent performance. These reports are essential for any organization with customer-facing support operations.
