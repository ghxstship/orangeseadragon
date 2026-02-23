# ATLVS Database Schema Optimization Audit

> **Scope**: Complete analysis of 40 migration files, cross-referenced against SITEMAP.md  
> **Goal**: Identify every optimization opportunity to become the undeniable industry leader across all verticals  
> **Date**: 2026-02-21  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Structural & 3NF Violations](#2-structural--3nf-violations)
3. [Missing & Dangling Foreign Keys](#3-missing--dangling-foreign-keys)
4. [Column Naming Inconsistencies](#4-column-naming-inconsistencies)
5. [Missing Tables & Entity Gaps](#5-missing-tables--entity-gaps)
6. [Field-Level Optimization by Vertical](#6-field-level-optimization-by-vertical)
7. [International & Multi-Currency Compliance](#7-international--multi-currency-compliance)
8. [Regulatory & Legal Compliance Gaps](#8-regulatory--legal-compliance-gaps)
9. [Indexing & Performance Optimization](#9-indexing--performance-optimization)
10. [Audit Trail & Data Integrity](#10-audit-trail--data-integrity)
11. [Duplicate & Overlapping Structures](#11-duplicate--overlapping-structures)
12. [ENUM Hardcoding vs Lookup Tables](#12-enum-hardcoding-vs-lookup-tables)
13. [JSONB Anti-Patterns](#13-jsonb-anti-patterns)
14. [UUID Array Anti-Patterns](#14-uuid-array-anti-patterns)
15. [Cascade Policy Review](#15-cascade-policy-review)
16. [RLS & Multi-Tenancy Gaps](#16-rls--multi-tenancy-gaps)
17. [Prioritized Implementation Roadmap](#17-prioritized-implementation-roadmap)

---

## 1. Executive Summary

The ATLVS schema spans **~120+ tables** across 15 verticals (Core, Productions, Assets, Workforce, Finance, CRM, Content/Talent, Experience, Workflows/Documents, Compliance/Reports, Programs/Forecasting, Network/Community, Account/Platform, Payroll/Time, Logistics). Prior consolidation work (migrations 00035–00039) addressed address normalization, rate card unification, and vendor SSOT. However, **significant optimization opportunities remain** across every category.

### Critical Findings Summary

| Category | Severity | Count |
|---|---|---|
| 3NF violations (inline duplicated data) | 🔴 Critical | 14 |
| Missing/dangling foreign keys | 🔴 Critical | 11 |
| Column naming inconsistencies (`org_id` vs `organization_id`) | 🟡 High | 8 tables |
| Missing tables for sitemap entities | 🟡 High | 9 |
| International compliance gaps (tax, labor, currency) | 🔴 Critical | 22 |
| UUID[] array anti-patterns (should be junction tables) | 🟡 High | 7 |
| JSONB overuse (queryable data stored as JSON) | 🟡 High | 18 |
| Duplicate/overlapping structures | 🟡 High | 6 |
| Missing composite indexes for common queries | 🟠 Medium | 15 |
| Audit trail gaps | 🟠 Medium | 12 |
| ENUM rigidity (should be lookup tables) | 🟠 Medium | 30+ |

---

## 2. Structural & 3NF Violations

### 2.1 Inline Address Fields (Partially Resolved)

Migration `00037` created `addresses` table and added `address_id` FK to `companies`, `contacts`, `venues`, `locations`, `events`. However:

**Still violating 3NF:**
| Table | Inline Fields Still Present | Fix |
|---|---|---|
| `contractors` | `address`, `city`, `state`, `country`, `postal_code` | Add `address_id UUID REFERENCES addresses(id)`, deprecate inline fields |
| `accommodations` | `hotel_address` | Add `address_id` for hotel location |
| `purchase_orders` | `shipping_address` (TEXT blob) | Add `shipping_address_id UUID REFERENCES addresses(id)` |
| `invoices` | `billing_address` (TEXT blob) | Add `billing_address_id`, `shipping_address_id` |
| `incident_reports` | `location` (TEXT blob) | Add `location_id UUID REFERENCES locations(id)` or `address_id` |
| `transportation` | `departure_location`, `arrival_location` (TEXT) | Add `departure_address_id`, `arrival_address_id` |
| `opportunities` | `location` (VARCHAR) | Add `address_id` or `location_id` |
| `marketplace_listings` | `location` (VARCHAR) | Add `address_id` |

### 2.2 Inline Contact Information Duplication

| Table | Duplicated Fields | SSOT Source |
|---|---|---|
| `talent_profiles` | `manager_name/email/phone`, `agent_name/email/phone` | Should reference `contacts` table via `manager_contact_id`, `agent_contact_id` |
| `venues` | `contact_name`, `contact_phone`, `email` | Should reference `contacts` via `primary_contact_id` |
| `locations` | `contact_name`, `contact_phone`, `contact_email` | Should reference `contacts` via `primary_contact_id` |
| `accommodations` | `guest_name`, `guest_email`, `guest_phone` | Should reference `contacts` or `users` via FK |
| `catering_orders` | `vendor_name`, `vendor_contact` | Should reference `companies` via `vendor_id` |
| `transportation` | `driver_name`, `driver_phone` | Should reference `contacts` via `driver_contact_id` |

### 2.3 Denormalized Counters Without Triggers

These counters will drift from actual data without maintenance triggers or materialized views:

| Table | Counter Column | Source of Truth |
|---|---|---|
| `guest_lists` | `entries_count`, `checked_in_count` | `COUNT(*)` from `guest_list_entries` |
| `crew_calls` | `total_positions`, `filled_positions` | `SUM(quantity_needed/filled)` from `crew_call_positions` |
| `discussions` | `views_count`, `replies_count` | `COUNT(*)` from `discussion_replies` |
| `community_posts` | `likes_count`, `comments_count`, `shares_count` | Junction table counts |
| `community_members` | `followers_count`, `following_count` | `COUNT(*)` from `community_follows` |
| `ticket_types` | `quantity_sold` | `COUNT(*)` from `tickets` |
| `forms` | `submissions_count` | `COUNT(*)` from `form_submissions` |
| `training_sessions` | `enrolled_count` | `COUNT(*)` from `training_session_attendees` |
| `opportunities` | `applications_count`, `views_count` | `COUNT(*)` from `opportunity_applications` |
| `marketplace_listings` | `views_count`, `inquiries_count` | Needs event tracking |

**Recommendation**: Create trigger functions for each counter, or replace with materialized views refreshed on write. Counter columns without triggers are a data integrity liability.

---

## 3. Missing & Dangling Foreign Keys

### 3.1 Dangling `vendor_id` References (Partially Fixed)

Migration `00035` added FK constraints for `invoices.company_id`, `purchase_orders.vendor_id`, `assets.vendor_id`, `asset_maintenance.vendor_id`, `purchase_requisition_items.preferred_vendor_id`. However:

**Still missing FK constraints:**
| Table | Column | Should Reference |
|---|---|---|
| `catering_orders` | `vendor_name` (VARCHAR) | Should be `vendor_id UUID REFERENCES companies(id)` |
| `runsheet_items` | `talent_id` (UUID, no FK) | Should `REFERENCES talent_profiles(id)` |
| `contracts` | `counterparty_id` (UUID, no FK) | Polymorphic — needs `CHECK` + conditional FK or junction |
| `payroll_runs` | `approved_by_id REFERENCES contacts(id)` | Should reference `users(id)` not `contacts` |
| `payroll_items` | `employee_id REFERENCES contacts(id)` | Should reference `users(id)` or `employee_profiles(id)` |
| `project_resources` | `contact_id REFERENCES contacts(id)` | Should reference `users(id)` for internal resources |
| `time_entries` | `approved_by_id REFERENCES contacts(id)` | Should reference `users(id)` |

### 3.2 Missing Cross-Module Relationships

| Relationship | Current State | Recommendation |
|---|---|---|
| `events` ↔ `venues` | `events.venue_id` (single FK) + `event_venues` junction | Remove `events.venue_id` (redundant with junction table) or make it a computed "primary venue" |
| `budgets` ↔ `projects/events` | Direct FK + separate `project_budgets`/`event_budgets` junction tables | Redundant — choose one pattern |
| `talent_bookings` ↔ `invoices` | No link | Add `invoice_id UUID REFERENCES invoices(id)` to `talent_bookings` or junction table |
| `crew_assignments` ↔ `timesheets` | No link | Add `crew_assignment_id` to `timesheet_entries` |
| `expenses` ↔ `invoices` | No link | Add `invoice_id` to `expenses` for billable expense invoicing |
| `contracts` ↔ `invoices` | No link | Add `contract_id` to `invoices` |
| `purchase_orders` ↔ `invoices` | No link | Add `purchase_order_id` to `invoices` for PO-backed invoicing |
| `ticket_orders` ↔ `payments` | No link | Add `payment_id` to `ticket_orders` |
| `campaigns` ↔ `deals` | No link | Add junction `campaign_deals` for attribution |
| `training_programs` ↔ `compliance_policies` | No link | Add `policy_id` to `training_programs` for compliance-driven training |

---

## 4. Column Naming Inconsistencies

### 4.1 `org_id` vs `organization_id`

Tables using `org_id` (non-standard):
- `payroll_runs`
- `payroll_items` (inherits via `payroll_run_id`, no direct org column)
- `project_resources`
- `time_entries`

All other tables (~100+) use `organization_id`. **This must be standardized** — it breaks generic org-scoping middleware, RLS policies, and the CSV import/export system.

**Recommendation**: Add migration to rename `org_id` → `organization_id` on all 3 tables, update RLS policies, update all API routes.

### 4.2 `uuid_generate_v4()` vs `gen_random_uuid()`

- Migrations 00001–00028: `uuid_generate_v4()`
- Migrations 00029+: `gen_random_uuid()`

Both work but `gen_random_uuid()` is preferred (built into PostgreSQL 13+, no extension needed). Not a breaking issue but should be standardized for new tables.

### 4.3 Inconsistent Status Patterns

| Pattern | Tables Using It | Issue |
|---|---|---|
| `status ENUM type` | ~40 tables | Rigid, requires migration to add values |
| `status VARCHAR + CHECK` | ~25 tables | Flexible but no type safety |
| `status TEXT + CHECK` | ~5 tables (payroll, time_entries) | Inconsistent with rest |

**Recommendation**: Migrate all `VARCHAR/TEXT + CHECK` status columns to proper ENUM types for type safety and documentation, OR migrate all ENUMs to a `status_types` lookup table for runtime flexibility.

---

## 5. Missing Tables & Entity Gaps

Cross-referencing SITEMAP.md entities against database tables:

| Sitemap Entity | Database Table | Gap |
|---|---|---|
| Leave Requests | `leave_requests` (00024) | ✅ Exists |
| Leave Balances/Policies | Missing | 🔴 Need `leave_policies`, `leave_balances`, `leave_accruals` tables |
| Shift Swaps | `shift_swaps` (00024) | ✅ Exists |
| Open Shifts | `open_shifts` (00024) | ✅ Exists |
| Benefits/Compensation | Missing | 🔴 Need `benefit_plans`, `employee_benefits`, `compensation_history` |
| Tax Configurations | Missing | 🔴 Need `tax_rates`, `tax_jurisdictions`, `tax_exemptions` |
| Chart of Accounts | Missing | 🔴 Need `chart_of_accounts`, `journal_entries`, `general_ledger` |
| Bank Reconciliation | Missing | 🔴 Need `bank_accounts`, `bank_transactions`, `reconciliation_sessions` |
| Exchange Rates | Missing | 🔴 Need `exchange_rates` table for multi-currency support |
| Recurring Invoices | Missing | 🟡 Need `recurring_invoice_templates` |
| Credit Notes | Missing | 🟡 Need `credit_notes` or extend `invoices` with type |
| Deposits/Retainers | Missing | 🟡 Need `deposits` table or extend `payments` |
| Asset Insurance | Missing | 🟡 Need `asset_insurance_policies` |
| Venue Contracts | Missing | 🟡 Extend `contracts` with venue-specific fields or junction |

---

## 6. Field-Level Optimization by Vertical

### 6.1 Finance

| Table | Missing Fields | Industry Standard |
|---|---|---|
| `invoices` | `tax_jurisdiction`, `tax_type` (VAT/GST/Sales), `exchange_rate`, `base_currency_amount`, `po_number`, `contract_id`, `recurring_template_id`, `late_fee_rate`, `early_payment_discount_rate`, `early_payment_discount_days` | SAP, QuickBooks, Xero all track these |
| `invoices` | `e_invoice_format` (UBL/CII/Peppol), `e_invoice_status`, `digital_signature` | EU e-invoicing mandate (2028), India GST, Brazil NF-e |
| `payments` | `payment_status` (pending/cleared/failed/reversed), `gateway_id`, `gateway_transaction_id`, `fee_amount`, `net_amount`, `reconciled_at`, `bank_account_id` | Stripe/PayPal integration fields |
| `expenses` | `exchange_rate`, `base_currency_amount`, `mileage_distance`, `mileage_rate`, `per_diem_type`, `project_phase_id` | Concur, Expensify standards |
| `budgets` | `revision_number`, `previous_version_id`, `variance_threshold_percent`, `alert_threshold_percent` | Budget versioning for audit trail |
| `contracts` | `governing_law`, `jurisdiction`, `dispute_resolution_method`, `insurance_requirements`, `indemnification_terms`, `force_majeure_clause` | Legal compliance essentials |

### 6.2 Workforce / People

| Table | Missing Fields | Industry Standard |
|---|---|---|
| `employee_profiles` | `date_of_birth`, `gender`, `ethnicity` (for EEO reporting), `disability_status`, `veteran_status`, `citizenship`, `work_authorization_type`, `work_authorization_expiry`, `i9_verified_at`, `tax_filing_status`, `tax_withholding_allowances`, `direct_deposit_accounts` (JSONB), `union_membership`, `collective_bargaining_unit`, `flsa_status` (exempt/non-exempt), `aca_status` (full_time/part_time/variable) | ADP, Workday, BambooHR |
| `timesheets` | `pay_period_type`, `overtime_calculation_method`, `meal_break_violations_count`, `rest_break_violations_count` | California/EU labor law compliance |
| `shifts` | `shift_type` (regular/overtime/holiday/on_call), `shift_differential_rate`, `minimum_rest_hours_after`, `split_shift_premium` | Labor law compliance |
| `contractors` | `w9_on_file`, `w9_received_date`, `1099_threshold_amount`, `insurance_certificate_url`, `insurance_expiry_date`, `contract_id` | IRS 1099 compliance |
| `performance_reviews` | `calibration_group_id`, `final_rating_after_calibration`, `pip_required`, `pip_start_date`, `pip_end_date`, `compensation_recommendation` | Workday, SuccessFactors |

### 6.3 CRM / Business

| Table | Missing Fields | Industry Standard |
|---|---|---|
| `companies` | `parent_company_id` (for corporate hierarchies), `duns_number`, `sic_code`, `naics_code`, `number_of_locations`, `founded_year`, `ownership_type`, `credit_rating`, `payment_terms_default`, `preferred_currency`, `billing_address_id`, `shipping_address_id` | Salesforce, HubSpot |
| `contacts` | `salutation`, `middle_name`, `suffix`, `preferred_language`, `timezone`, `do_not_call`, `do_not_email`, `email_opt_out_date`, `gdpr_consent_date`, `gdpr_consent_source`, `lead_source`, `lead_score` | GDPR/CAN-SPAM compliance |
| `deals` | `pipeline_id` (FK to `pipeline_stages` parent), `weighted_value` (generated: value × probability/100), `competitor_ids`, `champion_contact_id`, `decision_maker_contact_id`, `next_step`, `next_step_date`, `days_in_stage`, `last_activity_date` | Salesforce opportunity model |
| `activities` | `duration_minutes`, `location`, `call_recording_url`, `email_thread_id`, `meeting_link`, `attendee_ids` | Full activity tracking |
| `proposals` | `template_id`, `sections` (JSONB for structured proposal), `e_signature_status`, `e_signature_provider`, `signed_at`, `counter_signed_at` | DocuSign/PandaDoc integration |

### 6.4 Productions / Events

| Table | Missing Fields | Industry Standard |
|---|---|---|
| `events` | `event_format` (in_person/virtual/hybrid), `streaming_url`, `streaming_platform`, `registration_url`, `age_restriction`, `dress_code`, `accessibility_info`, `covid_policy`, `insurance_policy_id`, `permit_ids` (JSONB), `weather_contingency_plan` | Eventbrite, Cvent |
| `events` | `primary_language`, `supported_languages`, `country_code`, `region_code` | International event support |
| `venues` | `accessibility_rating`, `ada_compliant`, `fire_capacity`, `liquor_license`, `noise_ordinance_curfew`, `insurance_required`, `union_venue`, `union_jurisdiction` | Venue compliance |
| `talent_bookings` | `withholding_tax_rate`, `withholding_tax_amount`, `tax_form_type` (W-9/W-8BEN), `tax_form_received`, `royalty_rate`, `merchandise_split` | International talent tax compliance |
| `ticket_types` | `tax_rate`, `tax_inclusive`, `early_bird_price`, `early_bird_end`, `group_discount_threshold`, `group_discount_percent`, `accessibility_type`, `age_restriction` | Ticketmaster, Eventbrite |
| `ticket_orders` | `billing_address_id`, `ip_address`, `user_agent`, `promo_code_id`, `affiliate_id`, `stripe_payment_intent_id` | Fraud prevention, attribution |

### 6.5 Assets / Inventory

| Table | Missing Fields | Industry Standard |
|---|---|---|
| `assets` | `insurance_policy_id`, `insurance_value`, `replacement_cost`, `last_audit_date`, `next_audit_date`, `power_requirements`, `weight_lbs`, `dimensions_json`, `firmware_version`, `ip_address`, `mac_address` | IT asset management (ITAM) |
| `inventory_items` | `lot_number`, `expiry_date`, `hazmat_class`, `storage_requirements`, `minimum_order_quantity`, `lead_time_days`, `preferred_vendor_id`, `alternate_vendor_ids` | Warehouse management (WMS) |
| `asset_maintenance` | `downtime_hours`, `mtbf_hours` (mean time between failures), `warranty_claim_id`, `labor_hours`, `labor_cost` | CMMS standards |

### 6.6 Compliance / Risk

| Table | Missing Fields | Industry Standard |
|---|---|---|
| `compliance_policies` | `regulation_reference` (GDPR Art. X, OSHA §Y), `jurisdiction`, `applicable_regions`, `penalty_for_non_compliance`, `last_audit_date`, `next_audit_date` | GRC platforms (ServiceNow, Archer) |
| `risk_items` | `financial_impact_estimate`, `reputational_impact`, `operational_impact`, `insurance_coverage_applicable` | ISO 31000 risk management |
| `audit_findings` | `regulatory_reference`, `repeat_finding`, `original_finding_id`, `corrective_action_plan_id`, `verification_method` | SOX, ISO 27001 |
| `incident_reports` | `regulatory_notification_required`, `notification_deadline`, `notification_sent_at`, `notification_authority`, `data_subjects_affected_count` | GDPR 72-hour breach notification |

---

## 7. International & Multi-Currency Compliance

### 7.1 Currency Handling (Critical)

**Current state**: `currency VARCHAR(3) DEFAULT 'USD'` on ~25 tables. No exchange rate tracking, no base currency conversion.

**Required for international operations:**

```
CREATE TABLE exchange_rates (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    from_currency CHAR(3) NOT NULL,
    to_currency CHAR(3) NOT NULL,
    rate DECIMAL(18, 8) NOT NULL,
    rate_date DATE NOT NULL,
    source VARCHAR(50),  -- 'ecb', 'openexchangerates', 'manual'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(organization_id, from_currency, to_currency, rate_date)
);
```

**Every monetary table needs:**
- `currency CHAR(3) NOT NULL` (not VARCHAR, enforce ISO 4217)
- `exchange_rate DECIMAL(18, 8)` (rate at time of transaction)
- `base_currency_amount DECIMAL(14, 2)` (converted to org's base currency)

**Tables requiring these additions**: `invoices`, `payments`, `expenses`, `budgets`, `budget_line_items`, `purchase_orders`, `contracts`, `deals`, `proposals`, `talent_bookings`, `talent_payments`, `ticket_types`, `ticket_orders`, `accommodations`, `transportation`, `catering_orders`, `campaigns`, `timesheets`, `crew_assignments`, `rate_card_items`, `marketplace_listings`, `opportunities`

### 7.2 Tax Compliance

**Missing entirely — required for any commercial operation:**

```
-- Tax jurisdiction hierarchy (country → state → city)
CREATE TABLE tax_jurisdictions (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    name VARCHAR(255) NOT NULL,
    jurisdiction_type VARCHAR(20) NOT NULL,  -- country, state, city, special
    parent_id UUID REFERENCES tax_jurisdictions(id),
    country_code CHAR(2) NOT NULL,
    state_code VARCHAR(10),
    tax_authority_name VARCHAR(255),
    tax_authority_id VARCHAR(100),  -- EIN, VAT reg number, GST number
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tax rates per jurisdiction
CREATE TABLE tax_rates (
    id UUID PRIMARY KEY,
    jurisdiction_id UUID NOT NULL REFERENCES tax_jurisdictions(id),
    tax_type VARCHAR(50) NOT NULL,  -- sales_tax, vat, gst, withholding, excise
    rate DECIMAL(8, 5) NOT NULL,
    name VARCHAR(255) NOT NULL,
    effective_date DATE NOT NULL,
    end_date DATE,
    applies_to VARCHAR(50),  -- goods, services, digital, all
    is_compound BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Organization tax registrations
CREATE TABLE tax_registrations (
    id UUID PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES organizations(id),
    jurisdiction_id UUID NOT NULL REFERENCES tax_jurisdictions(id),
    registration_number VARCHAR(100) NOT NULL,
    registration_type VARCHAR(50) NOT NULL,  -- vat, gst, sales_tax, ein
    registered_date DATE NOT NULL,
    expiry_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 7.3 Localization Fields

| Table | Missing Fields | Purpose |
|---|---|---|
| `organizations` | `base_currency CHAR(3)`, `fiscal_year_start_month INTEGER`, `date_format VARCHAR(20)`, `number_format VARCHAR(20)`, `default_timezone VARCHAR(50)`, `default_language VARCHAR(10)`, `country_code CHAR(2)`, `tax_id_type VARCHAR(50)` | Org-level locale config |
| `users` | `preferred_language`, `preferred_timezone`, `preferred_date_format`, `preferred_currency` | User-level locale |
| `invoices` | `language CHAR(5)` (for multi-language invoice generation) | International invoicing |
| `email_templates` | `language CHAR(5)`, locale-aware template variants | Multi-language comms |

---

## 8. Regulatory & Legal Compliance Gaps

### 8.1 GDPR / Data Privacy

| Requirement | Current State | Gap |
|---|---|---|
| Right to erasure (Art. 17) | `deleted_at` on some tables | Need `deleted_at` on ALL tables with PII: `contacts`, `community_members`, `guest_list_entries`, `newsletter_subscribers`, `ticket_orders`, `form_submissions`, `contact_submissions`, `user_profiles`, `direct_messages` |
| Data retention policies | None | Need `retention_policy_id` or `retention_expires_at` on PII tables |
| Consent tracking | `policy_acknowledgments` exists | Need `data_processing_consents` table with purpose, legal basis, expiry |
| Data processing records (Art. 30) | None | Need `data_processing_activities` register |
| Cross-border transfer records | None | Need `data_transfer_records` for international data flows |

### 8.2 Labor Law Compliance

| Jurisdiction | Requirement | Gap |
|---|---|---|
| **US Federal (FLSA)** | Exempt/non-exempt classification | `employee_profiles.flsa_status` missing |
| **US Federal (ACA)** | Full-time equivalency tracking | `employee_profiles.aca_status` missing |
| **US Federal (EEO)** | Demographic reporting | `employee_profiles` missing EEO fields |
| **US State (CA)** | Meal/rest break tracking | `shifts` missing break compliance fields |
| **US State (CA)** | Pay transparency | `positions` missing `salary_range_min/max` |
| **EU Working Time Directive** | Max 48hr/week, 11hr rest between shifts | No enforcement mechanism in `shifts` |
| **EU (GDPR)** | Employee data access requests | No employee data export mechanism |
| **Australia (Fair Work)** | Award rates, penalty rates | `rate_card_items` missing award classification |
| **UK (IR35)** | Contractor determination | `contractors` missing IR35 status fields |
| **India (EPF/ESI)** | Provident fund, insurance | `employee_profiles` missing statutory deduction fields |

### 8.3 Financial Regulations

| Regulation | Requirement | Gap |
|---|---|---|
| **SOX (US)** | Immutable financial records | `invoices`, `payments`, `expenses` allow UPDATE — need append-only audit |
| **EU e-Invoicing** | UBL/CII/Peppol format support | No e-invoice fields on `invoices` |
| **India GST** | HSN codes, GSTIN validation | No goods classification fields |
| **Brazil NF-e** | Electronic fiscal document | No fiscal document fields |
| **PCI DSS** | No card data storage | `payments` has no card data (✅ good), but `bank_account_last4` in `payroll_items` needs encryption flag |
| **Anti-Money Laundering** | Transaction monitoring thresholds | No AML screening fields on `payments`, `ticket_orders` |

### 8.4 Event-Specific Regulations

| Regulation | Requirement | Gap |
|---|---|---|
| **Fire Marshal capacity** | Legal max capacity per space | `venues`/`venue_spaces` have capacity but no `fire_marshal_capacity` or `permit_number` |
| **Liquor licensing** | License tracking per venue/event | No `liquor_license` fields |
| **Noise ordinances** | Curfew times per venue | No `noise_curfew_time` on `venues` |
| **Accessibility (ADA/DDA)** | Compliance tracking | No accessibility fields on `venues`, `events` |
| **Insurance** | Event liability insurance | No `insurance_policies` table |
| **Permits** | Event permits tracking | No `event_permits` table |

---

## 9. Indexing & Performance Optimization

### 9.1 Missing Composite Indexes for Common Queries

| Table | Recommended Index | Query Pattern |
|---|---|---|
| `invoices` | `(organization_id, status, due_date)` | Dashboard: overdue invoices |
| `expenses` | `(organization_id, user_id, status)` | My pending expenses |
| `tasks` | `(project_id, status, assigned_to)` | Project board by assignee |
| `crew_assignments` | `(user_id, status, crew_call_id)` | My upcoming assignments |
| `talent_bookings` | `(organization_id, performance_date, status)` | Upcoming bookings calendar |
| `tickets` | `(event_id, status)` | Event ticket dashboard |
| `time_entries` | `(org_id, user_id, date)` | Weekly timesheet view |
| `notifications` | `(user_id, is_read, created_at DESC)` | Unread notifications |
| `audit_logs` | `(organization_id, entity_type, entity_id, created_at)` | Entity audit history |
| `workflow_runs` | `(organization_id, status, created_at DESC)` | Active workflows |
| `calendar_events` | `(organization_id, user_id, start_time, end_time)` | Calendar range query |
| `search_index` | `(organization_id, entity_type)` + GIN on `search_vector` | Scoped search |

### 9.2 Missing Partial Indexes

| Table | Recommended Partial Index | Purpose |
|---|---|---|
| `tasks` | `WHERE status NOT IN ('completed', 'cancelled')` | Active tasks only |
| `crew_assignments` | `WHERE status IN ('invited', 'confirmed')` | Pending/active assignments |
| `talent_bookings` | `WHERE status NOT IN ('cancelled', 'completed')` | Active bookings |
| `contracts` | `WHERE status = 'active' AND end_date IS NOT NULL` | Expiring contracts (exists but verify) |
| `user_certifications` | `WHERE status = 'active' AND expiry_date IS NOT NULL` | Expiring certs (exists ✅) |

### 9.3 Missing GIN Indexes for JSONB Queries

| Table | Column | Recommended |
|---|---|---|
| `events` | `settings`, `metadata` | GIN index if queried |
| `assets` | `specifications`, `custom_fields` | GIN index for search |
| `custom_field_values` | `value` | GIN index (exists ✅) |
| `workflow_runs` | `context` | GIN index for workflow filtering |

---

## 10. Audit Trail & Data Integrity

### 10.1 Tables Missing `created_by`

These tables track user-created data but have no `created_by` field:

- `budget_line_items`
- `invoice_line_items`
- `purchase_order_items`
- `purchase_requisition_items`
- `crew_call_positions`
- `runsheet_items`
- `cues`
- `rider_items`
- `setlist_items`
- `form_fields`
- `checklist_items`
- `deal_products`

### 10.2 Tables Missing `deleted_at` (Soft Delete)

Critical for audit compliance — these tables should support soft delete:

- `contacts` (GDPR right to erasure with retention)
- `companies`
- `deals`
- `invoices`
- `expenses`
- `contracts`
- `talent_profiles`
- `talent_bookings`
- `documents`
- `community_members`
- `marketplace_listings`

### 10.3 Immutable Financial Records

Per SOX/GAAP, financial records should be append-only after finalization:

| Table | Current | Recommendation |
|---|---|---|
| `invoices` | Mutable | Add `is_locked BOOLEAN DEFAULT FALSE`, trigger to prevent UPDATE when `status IN ('sent', 'paid')` |
| `payments` | Mutable | Add `is_locked BOOLEAN DEFAULT TRUE` (payments should be immutable; corrections via credit notes) |
| `payroll_runs` | Mutable | Lock after `status = 'paid'` |
| `journal_entries` | Missing | Create as append-only (no UPDATE/DELETE) |

---

## 11. Duplicate & Overlapping Structures

### 11.1 Training Systems Overlap

Two parallel training systems exist:
1. `training_materials` + `training_completions` (migration 00013, compliance-focused)
2. `training_programs` + `training_assignments` + `training_sessions` + `training_session_attendees` (migration 00035, HR-focused)

**Recommendation**: Consolidate into single training system. `training_programs` is the richer model — migrate `training_materials` data into it and deprecate.

### 11.2 Time Tracking Overlap

Three time tracking mechanisms:
1. `timesheet_entries` (migration 00004, workforce)
2. `task_time_entries` (migration 00016, project management)
3. `time_entries` (migration 00029, generic)

**Recommendation**: Consolidate into `time_entries` as SSOT. Add `timesheet_id`, `task_id`, `shift_id` FKs. Deprecate `timesheet_entries` and `task_time_entries`.

### 11.3 Comment Systems Overlap

Multiple comment tables:
1. `task_comments` (migration 00016)
2. `document_comments` (migration 00009)
3. `community_comments` (migration 00008)
4. `comments` (generic, referenced in API routes)

**Recommendation**: Create unified `comments` table with polymorphic `entity_type`/`entity_id` pattern (matching existing `checklists`, `custom_field_values` pattern). Keep `document_comments` separate due to selection range tracking.

### 11.4 File/Attachment Systems Overlap

Multiple attachment patterns:
1. `task_attachments` (migration 00016)
2. `asset_documents` (migration 00016)
3. `file_attachments` (referenced in API routes)
4. Various `attachments JSONB` columns on `task_comments`, `direct_messages`, `thread_messages`, `incident_reports`

**Recommendation**: Create unified `file_attachments` table with polymorphic entity reference. Migrate JSONB attachment arrays to proper rows.

### 11.5 User Profile Overlap

Three user extension tables:
1. `users` (core, migration 00001 + 20260219)
2. `user_profiles` (public/network profile, migration 00014)
3. `employee_profiles` (HR data, migration 00035)

**This is actually correct** — each serves a distinct purpose. But ensure clear ownership:
- `users`: Authentication + basic identity
- `employee_profiles`: HR/payroll data (org-scoped)
- `user_profiles`: Public networking profile

---

## 12. ENUM Hardcoding vs Lookup Tables

### 12.1 ENUMs That Should Be Lookup Tables

These ENUMs are business-configurable and will need runtime modification without migrations:

| ENUM | Reason for Lookup Table |
|---|---|
| `event_type` | Organizations define their own event types |
| `talent_type` | Industry-specific talent categories |
| `company_type` | CRM pipeline customization |
| `deal_type` | Sales process customization |
| `campaign_type` | Marketing channel customization |
| `material_type` | Content type customization |
| `venue_type` | Venue classification customization |
| `budget_category_type` | Already has lookup table ✅ |
| `cue_department` | Production department customization |
| `rider_item_category` | Hospitality customization |

**Recommendation**: Create `lookup_values` table:
```sql
CREATE TABLE lookup_values (
    id UUID PRIMARY KEY,
    organization_id UUID REFERENCES organizations(id),  -- NULL = system default
    lookup_type VARCHAR(100) NOT NULL,
    value VARCHAR(100) NOT NULL,
    label VARCHAR(255) NOT NULL,
    description TEXT,
    position INTEGER DEFAULT 0,
    is_default BOOLEAN DEFAULT FALSE,
    is_system BOOLEAN DEFAULT FALSE,  -- Cannot be deleted
    is_active BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(organization_id, lookup_type, value)
);
```

### 12.2 ENUMs That Should Remain ENUMs

These represent system states with business logic attached:
- `project_status`, `task_status` (workflow state machines)
- `invoice_status`, `expense_status`, `po_status` (financial state machines)
- `approval_request_status`, `workflow_run_status` (engine states)
- All `*_status` ENUMs tied to state machine transitions

---

## 13. JSONB Anti-Patterns

### 13.1 Queryable Data Stored as JSONB

These JSONB columns contain structured, queryable data that should be normalized:

| Table | Column | Should Be |
|---|---|---|
| `certification_types` | `departments UUID[]` | Junction table `certification_type_departments` |
| `certification_types` | `positions UUID[]` | Junction table `certification_type_positions` |
| `crew_call_positions` | `required_certifications UUID[]` | Junction table |
| `crew_call_positions` | `required_skills UUID[]` | Junction table |
| `training_programs` | `required_for_departments UUID[]` | Junction table |
| `training_programs` | `required_for_positions UUID[]` | Junction table |
| `training_materials` | `departments UUID[]` | Junction table |
| `training_materials` | `positions UUID[]` | Junction table |
| `audit_schedules` | `auditors UUID[]` | Junction table `audit_schedule_auditors` |
| `catering_orders` | `menu_items JSONB` | Normalize to `catering_order_items` table |
| `catering_orders` | `dietary_requirements JSONB` | Normalize or use structured type |
| `site_surveys` | 8× assessment JSONB columns | Normalize to `site_survey_assessments` table |
| `talent_profiles` | `gallery_urls JSONB` | Normalize to `talent_media` table |
| `venues` | `gallery_urls JSONB` | Normalize to `venue_media` table |
| `community_posts` | `media_urls JSONB` | Normalize to `post_media` table |
| `social_posts` | `media_urls JSONB` | Normalize to `social_post_media` table |
| `incident_reports` | `witnesses TEXT[]` | Normalize to `incident_witnesses` table |
| `incident_reports` | `attachments JSONB` | Normalize to `incident_attachments` table |

### 13.2 JSONB That Is Correctly Used

These JSONB columns store truly schemaless/config data — keep as-is:
- `settings`, `metadata`, `config` columns (runtime configuration)
- `custom_fields` (user-defined, backed by `custom_field_definitions`)
- `trigger_config`, `conditions` (workflow engine)
- `specifications`, `technical_specs` (product specs vary by category)
- `engagement_data` (social media metrics, schema varies by platform)

---

## 14. UUID Array Anti-Patterns

All `UUID[]` columns should be replaced with proper junction tables for referential integrity:

| Table | Column | Junction Table Needed |
|---|---|---|
| `certification_types` | `departments UUID[]` | `certification_type_departments(cert_type_id, department_id)` |
| `certification_types` | `positions UUID[]` | `certification_type_positions(cert_type_id, position_id)` |
| `crew_call_positions` | `required_certifications UUID[]` | `crew_position_certifications(position_id, cert_type_id)` |
| `crew_call_positions` | `required_skills UUID[]` | `crew_position_skills(position_id, skill_id)` |
| `training_programs` | `required_for_departments UUID[]` | `training_program_departments(program_id, department_id)` |
| `training_programs` | `required_for_positions UUID[]` | `training_program_positions(program_id, position_id)` |
| `training_materials` | `departments UUID[]` | `training_material_departments(material_id, department_id)` |
| `training_materials` | `positions UUID[]` | `training_material_positions(material_id, position_id)` |
| `audit_schedules` | `auditors UUID[]` | `audit_schedule_auditors(schedule_id, user_id)` |

**Why this matters**: UUID arrays cannot enforce referential integrity (no FK constraint), cannot be JOINed efficiently, and break when referenced records are deleted.

---

## 15. Cascade Policy Review

### 15.1 Dangerous CASCADE Deletes

These `ON DELETE CASCADE` policies could cause unintended mass data loss:

| Table | FK | Risk |
|---|---|---|
| `expenses.user_id` | `ON DELETE CASCADE` | Deleting a user deletes ALL their expenses (financial records!) |
| `timesheets.user_id` | Inherits via org | Should be `ON DELETE RESTRICT` for paid timesheets |
| `activities.company_id` | `ON DELETE CASCADE` | Deleting a company deletes all CRM activities |
| `activities.contact_id` | `ON DELETE CASCADE` | Deleting a contact deletes all activities |
| `activities.deal_id` | `ON DELETE CASCADE` | Deleting a deal deletes all activities |

**Recommendation**: Financial and audit-relevant records should use `ON DELETE RESTRICT` or `ON DELETE SET NULL`, never `CASCADE`. Only child records with no independent value (line items, junction rows) should cascade.

### 15.2 Missing ON DELETE Policies

Several FK columns have no explicit `ON DELETE` clause (defaults to `NO ACTION`/`RESTRICT`):
- `payroll_items.employee_id`
- `project_resources.contact_id`
- `time_entries.approved_by_id`

---

## 16. RLS & Multi-Tenancy Gaps

### 16.1 Tables Missing RLS

These tables have no RLS policies enabled:

- `event_days`
- `runsheet_items`
- `cues`
- `rider_items`
- `setlist_items`
- `proposal_items`
- `invoice_line_items`
- `budget_line_items`
- `purchase_requisition_items`
- `purchase_order_items`
- `deal_products`
- `deal_team_members`
- `task_watchers`
- `task_comments`
- `task_attachments`
- `task_time_entries`
- `form_fields`
- `form_submissions`
- `checklist_template_items`
- `checklist_items`
- `document_versions`
- `document_comments`
- `document_shares`

**These inherit security from parent table JOINs in practice**, but for defense-in-depth, child tables should have RLS policies that verify the parent's org membership.

### 16.2 Inconsistent RLS Patterns

Two patterns are used:
1. **Subquery pattern**: `USING (organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()))`
2. **Function pattern**: `USING (is_organization_member(organization_id))`

**Recommendation**: Standardize on the function pattern for performance (function result can be cached per-transaction).

---

## 17. Prioritized Implementation Roadmap

### Phase 1: Critical Data Integrity (Week 1-2)
1. **Standardize `org_id` → `organization_id`** on `payroll_runs`, `project_resources`, `time_entries`
2. **Fix FK references**: `payroll_runs.approved_by_id`, `payroll_items.employee_id`, `project_resources.contact_id`, `time_entries.approved_by_id` → reference `users(id)` not `contacts(id)`
3. **Add missing FKs**: `runsheet_items.talent_id`, `catering_orders.vendor_id`
4. **Replace UUID[] arrays** with junction tables (9 instances)
5. **Add counter maintenance triggers** for all denormalized count columns

### Phase 2: International & Financial Compliance (Week 3-4)
6. **Create `exchange_rates` table**
7. **Add `exchange_rate`, `base_currency_amount`** to all monetary tables
8. **Create tax infrastructure**: `tax_jurisdictions`, `tax_rates`, `tax_registrations`
9. **Add e-invoicing fields** to `invoices`
10. **Create `chart_of_accounts`, `journal_entries`** for proper double-entry bookkeeping
11. **Add financial record locking** (immutability after finalization)

### Phase 3: Regulatory Compliance (Week 5-6)
12. **Add GDPR fields**: `deleted_at` on all PII tables, `data_processing_consents` table
13. **Add labor law fields** to `employee_profiles`, `shifts`, `contractors`
14. **Add `leave_policies`, `leave_balances`** tables
15. **Add `benefit_plans`, `employee_benefits`** tables
16. **Create `insurance_policies`, `event_permits`** tables

### Phase 4: Normalization & Consolidation (Week 7-8)
17. **Complete address normalization** for remaining 8 tables
18. **Normalize inline contact references** (talent_profiles, venues, locations, etc.)
19. **Consolidate time tracking** into single `time_entries` table
20. **Consolidate training systems** into `training_programs` hierarchy
21. **Create unified `file_attachments`** table
22. **Migrate JSONB arrays** to proper normalized tables (media, witnesses, menu items)

### Phase 5: CRM & Business Enhancement (Week 9-10)
23. **Add missing CRM fields** (company hierarchy, lead scoring, deal pipeline FK)
24. **Add `bank_accounts`, `bank_transactions`, `reconciliation_sessions`**
25. **Add `recurring_invoice_templates`, `credit_notes`**
26. **Create `lookup_values`** table for configurable ENUMs
27. **Add cross-module relationships** (talent→invoices, expenses→invoices, PO→invoices, etc.)

### Phase 6: Performance & Polish (Week 11-12)
28. **Add composite indexes** for all common query patterns
29. **Add partial indexes** for active-record queries
30. **Enable RLS on all child tables** with parent-chain verification
31. **Standardize RLS to function pattern**
32. **Add `created_by`** to all content tables missing it
33. **Add `deleted_at`** soft delete to all entity tables
34. **Standardize UUID generation** to `gen_random_uuid()`

---

## Appendix A: Table Count by Module

| Module | Tables | Key Tables |
|---|---|---|
| Core | 8 | organizations, users, roles, departments, positions, organization_members, workspaces |
| Projects | 7 | projects, project_members, task_lists, tasks, task_assignments, task_dependencies, milestones |
| Events/Production | 10 | events, event_days, stages, show_calls, runsheets, runsheet_items, cue_sheets, cues, production_notes, incident_reports |
| Assets/Inventory | 10 | asset_categories, locations, assets, asset_kits, asset_kit_items, asset_check_actions, asset_reservations, asset_maintenance, inventory_items, inventory_transactions |
| Workforce | 14 | certification_types, user_certifications, skills, user_skills, rate_cards, rate_card_items, user_availability, crew_calls, crew_call_positions, crew_assignments, shifts, timesheets, timesheet_entries, contractors |
| Finance | 12 | budget_categories, budgets, budget_line_items, invoices, invoice_line_items, payments, expenses, purchase_requisitions, purchase_requisition_items, purchase_orders, purchase_order_items, contracts |
| CRM | 10 | companies, contacts, deals, pipeline_stages, activities, proposals, proposal_items, venues, venue_spaces, venue_availability |
| Content/Talent | 12 | media, brand_guidelines, campaigns, marketing_materials, social_posts, content_approvals, talent_profiles, talent_bookings, riders, rider_items, setlists, setlist_items |
| Experience | 10 | ticket_types, ticket_orders, tickets, guest_lists, guest_list_entries, hospitality_requests, accommodations, transportation, catering_orders, community_members |
| Workflows/Documents | 12 | workflow_templates, workflow_steps, workflow_runs, workflow_step_executions, approval_workflows, approval_requests, approval_decisions, document_folders, documents, document_versions, document_comments, document_shares |
| Compliance/Reports | 16 | compliance_policies, policy_versions, policy_acknowledgments, risk_assessments, risk_items, risk_mitigations, audit_schedules, audit_findings, compliance_incidents, report_definitions, report_schedules, report_exports, insight_reports, anomaly_alerts, predictions, recommendations |
| Programs/Forecasting | 10 | programs, program_projects, program_members, program_objectives, program_metrics, portfolios, portfolio_programs, forecasts, forecast_periods, forecast_items |
| Network/Community | 18 | discussions, discussion_replies, challenges, marketplace_listings, opportunities, connections, user_profiles, direct_messages, message_threads, public_pages, public_events, newsletter_subscribers, testimonials, faq_items |
| Additional | 12 | email_templates, email_sends, sms_templates, sms_sends, forms, form_fields, form_submissions, checklists, checklist_items, calendar_events, saved_views, search_index |

## Appendix B: Quick Reference — All Recommended New Tables

| Table | Module | Priority |
|---|---|---|
| `exchange_rates` | Finance | P1 |
| `tax_jurisdictions` | Finance | P1 |
| `tax_rates` | Finance | P1 |
| `tax_registrations` | Finance | P1 |
| `chart_of_accounts` | Finance | P2 |
| `journal_entries` | Finance | P2 |
| `bank_accounts` | Finance | P3 |
| `bank_transactions` | Finance | P3 |
| `reconciliation_sessions` | Finance | P3 |
| `recurring_invoice_templates` | Finance | P3 |
| `credit_notes` | Finance | P3 |
| `leave_policies` | People | P2 |
| `leave_balances` | People | P2 |
| `leave_accruals` | People | P2 |
| `benefit_plans` | People | P2 |
| `employee_benefits` | People | P2 |
| `compensation_history` | People | P2 |
| `data_processing_consents` | Compliance | P2 |
| `data_processing_activities` | Compliance | P2 |
| `insurance_policies` | Operations | P3 |
| `event_permits` | Productions | P3 |
| `lookup_values` | Platform | P3 |
| 9× junction tables (UUID[] replacements) | Various | P1 |
