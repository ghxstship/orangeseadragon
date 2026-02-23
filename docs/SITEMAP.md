# ATLVS — Comprehensive Sitemap

> **Generated**: 2026-02-22
> **Total Pages**: 340 | **API Routes**: 322 | **Entity Schemas**: 198 | **Layout Templates**: 12

---

## Table of Contents

1. [Application Architecture Overview](#application-architecture-overview)
2. [Public Routes](#public-routes)
3. [Authentication Routes](#authentication-routes)
4. [Onboarding Routes](#onboarding-routes)
5. [Core Module](#core-module)
6. [Productions Module](#productions-module)
7. [Operations Module](#operations-module)
8. [People Module](#people-module)
9. [Assets Module](#assets-module)
10. [Business Module](#business-module)
11. [Finance Module](#finance-module)
12. [Analytics Module](#analytics-module)
13. [Network Module](#network-module)
14. [Account & Settings](#account--settings)
15. [Shared UI Layer](#shared-ui-layer)
16. [API Routes](#api-routes)

---

## Application Architecture Overview

### Route Groups (Next.js App Router)

| Group | Layout | Auth | Description |
|---|---|---|---|
| `(auth)` | `AuthTemplate` | Public | Login, register, password reset, MFA, SSO |
| `(onboarding)` | `OnboardingProvider` + step wizard | Authenticated | Post-registration setup flow |
| `(app)` | `AppShell` (sidebar + top bar) | Authenticated + org-scoped | All protected application pages |
| Root | Minimal | Public | Landing, legal, payments, public profiles |

### Layout System (12 Templates)

| Layout | Purpose | Used By |
|---|---|---|
| `ListLayout` | Entity list with subpage tabs, search, filters, bulk actions, CSV import/export | ~175 CrudList pages |
| `DetailLayout` | Entity detail with tabs, sidebar, overview stats | ~30 CrudDetail pages |
| `FormLayout` | Schema-driven create/edit forms with sectioned fields | All entity create/edit |
| `DashboardLayout` | Widget grid with drag-and-drop customization | Dashboard, hub pages |
| `SplitLayout` | Resizable master-detail panels (mobile: stacked) | Inbox, messages |
| `WorkspaceLayout` | Full-width canvas with toolbar | Call sheet, settlement, run sheet, invoice builder |
| `DocumentLayout` | Document editor with collaboration sidebar | Document editor |
| `CanvasLayout` | Free-form visual builder | Workflow builder |
| `SettingsLayout` | Sidebar nav + content area | Account pages |
| `WizardLayout` | Step-by-step progression | Onboarding, auth |
| `EmptyLayout` | Minimal wrapper | Error pages, public pages |
| `ErrorLayout` | Error state display | 404, 500 |

### Global UI Overlays (Available on All Pages)

| Component | Trigger | Description |
|---|---|---|
| **Command Palette** | `⌘K` | Universal search, navigation, entity creation, quick actions across 6 groups |
| **Notification Center** | Bell icon (top bar) | Real-time notifications panel with mark-read, filters |
| **Copilot Drawer** | AI icon (top bar) | AI assistant side drawer |
| **Cookie Consent Banner** | First visit | GDPR/CCPA consent with 4 categories |
| **Mobile Sidebar** | Hamburger menu (`md:hidden`) | Sheet drawer from left on mobile |
| **Keyboard Shortcuts Dialog** | `?` | Full shortcut reference |

### Shared Modals & Dialogs

| Component | Purpose |
|---|---|
| `CreateModal` | Schema-driven entity creation form |
| `EditModal` | Schema-driven entity edit form |
| `ConfirmDialog` / `ConfirmationDialog` | Destructive action confirmation |
| `PreviewModal` | Record preview overlay |
| `ShareModal` | Share record via link/email |
| `ExportModal` | Export configuration (format, fields, filters) |
| `ImportModal` | Generic data import |
| `BulkEditModal` | Bulk field update for selected records |
| `CsvImportModal` | 5-step CSV import wizard (upload → map → preview → import → complete) |
| `ReportSubscriptionModal` | Schedule report delivery |
| `ScannerModal` | QR/barcode scanner (advancing module) |
| `AlertDialog` | System alerts requiring acknowledgment |

### Shared Form Fields (16 Types)

`TextField` · `TextareaField` · `NumberField` · `CurrencyField` · `DateField` · `DatetimeField` · `SelectField` · `MultiselectField` · `CheckboxField` · `SwitchField` · `RelationField` · `FileField` · `ImageField` · `ColorField` · `LocationField` · `TagsField` · `RichtextField`

### Data Views (10 Types)

`DataTable` (table) · `KanbanBoard` (kanban) · `CalendarView` (calendar) · `TimelineView` (timeline) · `GanttView` (gantt) · `ListView` (list) · `MapView` (map) · `MatrixView` (matrix) · `WorkloadView` (workload) · `MasterCalendar` (unified calendar)

### Design System Primitives (55 Components)

`Accordion` · `Alert` · `AlertDialog` · `AspectRatio` · `Avatar` · `AvatarGroup` · `Badge` · `BentoGrid` · `Breadcrumb` · `Button` · `Calendar` · `Card` · `Carousel` · `Checkbox` · `Collapsible` · `ColorPicker` · `Command` · `ContextMenu` · `DatePicker` · `Dialog` · `Drawer` · `DropdownMenu` · `GlassCard` · `HoverCard` · `Input` · `InputOTP` · `Label` · `Menubar` · `Motion` · `NavigationMenu` · `PageTransition` · `Pagination` · `PasswordStrength` · `Popover` · `Progress` · `RadioGroup` · `Resizable` · `RichTextEditor` · `ScrollArea` · `Select` · `Separator` · `Sheet` · `Skeleton` · `Slider` · `Switch` · `Table` · `Tabs` · `Textarea` · `Timeline` · `Toast` · `Toggle` · `ToggleGroup` · `Tooltip` · `TreeView`

---

## Public Routes

### `/` — Landing Page
- **Layout**: Minimal
- **Auth**: Public
- **Content**: Marketing landing page with CTA to login/register

### `/privacy` — Privacy Policy
- **Layout**: Minimal
- **Auth**: Public
- **Content**: Static legal page

### `/terms` — Terms of Service
- **Layout**: Minimal
- **Auth**: Public
- **Content**: Static legal page

### `/payments/success` — Payment Success
- **Layout**: Minimal
- **Auth**: Public
- **Content**: Stripe payment confirmation with order summary

### `/p/[slug]` — Public Profile
- **Layout**: Minimal
- **Auth**: Public
- **Components**: `ProfileViewTracker`, `ProfileLinks`, `ContactForm`
- **Content**: Public-facing user/org profile with contact form, social links

### `/client-portal/[token]` — Client Portal Access
- **Layout**: Minimal
- **Auth**: Token-based (public)
- **Components**: `ClientPortalAccessView`
- **Content**: Token-authenticated client view of project status, documents, invoices

---

## Authentication Routes

> **Layout**: `AuthTemplate` | **Route Group**: `(auth)`

### `/login` — Sign In
- **Form**: Email + password
- **Features**: Remember me, OAuth buttons, magic link option, SSO redirect
- **Links**: Register, forgot password, magic link

### `/register` — Create Account
- **Form**: Name, email, password (with `PasswordStrength` indicator)
- **Features**: OAuth registration, terms acceptance checkbox
- **Links**: Login

### `/forgot-password` — Forgot Password
- **Form**: Email address
- **Features**: Sends password reset email via Supabase Auth
- **Links**: Back to login

### `/reset-password` — Reset Password
- **Form**: New password + confirm (with `PasswordStrength`)
- **Features**: Token-validated from email link

### `/magic-link` — Magic Link Login
- **Form**: Email address
- **Features**: Passwordless authentication via email OTP

### `/verify-email` — Email Verification
- **Content**: Confirmation page after email verification link click

### `/verify-mfa` — Two-Factor Authentication
- **Form**: 6-digit TOTP code (`InputOTP`)
- **Features**: MFA challenge after password login

### `/sso/[provider]` — SSO Callback
- **Content**: OAuth callback handler for external identity providers

### `/invite/[token]` — Accept Invitation
- **Form**: Set password for invited user
- **Features**: Token validation, org membership creation

---

## Onboarding Routes

> **Layout**: `OnboardingProvider` + step wizard | **Route Group**: `(onboarding)`

### `/onboarding` — Account Type Selection
- **Form**: Account type radio selection (individual, team, enterprise)
- **Features**: Account-type-aware step progression

### `/onboarding/profile` — Profile Setup
- **Form**: First name, last name, job title, bio
- **Components**: `AvatarUpload` (Supabase Storage)
- **Features**: Avatar crop/upload, saves to `users` table

### `/onboarding/organization` — Organization Setup
- **Form**: Organization name, industry, company size
- **Features**: Creates/updates `organizations` record

### `/onboarding/team` — Invite Team
- **Form**: Email addresses for batch invitation
- **Features**: Sends invitation emails

### `/onboarding/preferences` — Preferences
- **Form**: Theme, timezone, date format, currency, language
- **Features**: Saves to `user_preferences` via preference cascade

### `/onboarding/integrations` — Connect Integrations
- **Content**: OAuth connection cards for Slack, Google Calendar, etc.

### `/onboarding/tour` — Product Tour
- **Content**: Interactive walkthrough of key features

### `/onboarding/complete` — Onboarding Complete
- **Content**: Success confirmation, redirect to dashboard
- **Features**: Marks `onboarding_completed_at` on user record

---

## Core Module

> **Sidebar Section**: CORE (always expanded) | **Route Prefix**: `/core`

### `/core/dashboard` — Dashboard
- **Layout**: `DashboardLayout`
- **Widgets**: `QuickStatsWidget`, `TodayScheduleWidget`, `MyTasksWidget`, `RecentActivityWidget`, `InboxSummaryWidget`, `ActiveEventsWidget`, `CrewStatusWidget`, `ProjectProgressWidget`, `SetupChecklistWidget`, `QuickActionsWidget`, `MetricsWidget`
- **Features**: Drag-and-drop widget grid, customizable layout, real-time data
- **Quick Actions**: New task, new project, clock in, submit expense
- **KPIs**: 6 stat cards (active projects, pending tasks, upcoming events, hours this week, pending approvals, unread messages)

### `/core/dashboard/customize` — Dashboard Customization
- **Layout**: `DashboardLayout`
- **Components**: `QuickActionsEditor`, `DashboardGrid`
- **Features**: Add/remove/reorder widgets, save layout to `dashboard_layouts` table

### `/core/calendar` — Calendar
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `calendar`
- **Views**: Calendar (default), list
- **Features**: Unified view of events, tasks, deadlines, shifts
- **Subpages**: All events

### `/core/calendar/[id]` — Calendar Event Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Tabs**: Overview, Attendees, Files, Comments, Activity

### `/core/calendar/[id]/edit` — Edit Calendar Event
- **Layout**: `FormLayout`
- **Form**: Title, date/time, location, description, attendees, recurrence

### `/core/calendar/new` — New Calendar Event
- **Layout**: `FormLayout`
- **Form**: Same as edit

### `/core/tasks` — Tasks
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `task`
- **Subpages**: All, My Tasks, Backlog, In Progress, Completed
- **Views**: Table (default), kanban, calendar, timeline
- **Tabs (detail)**: Overview, Subtasks, Time, Comments, Files, Activity
- **Sidebar (detail)**: Properties, Quick Actions, Recent Activity
- **Form Sections**: Basic Info (title, assignee, status, priority), Details (description, due date, project, tags), Settings (estimated hours, billable)
- **Actions**: Assign, change status, duplicate, add subtask, log time
- **Components**: `SubtaskList`, `ChecklistWidget`, `DependencyPicker`, `InlineEdit`

### `/core/tasks/[id]` — Task Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Tabs**: Overview, Subtasks, Time, Comments, Files, Activity
- **Sidebar**: Properties (status, priority, assignee, due date), Quick Actions (log time, add subtask), Recent Activity

### `/core/tasks/[id]/edit` — Edit Task
- **Layout**: `FormLayout`

### `/core/tasks/new` — New Task
- **Layout**: `FormLayout`

### `/core/tasks/my-tasks` — My Tasks
- **Layout**: Custom (PageShell)
- **Views**: List, kanban, calendar
- **Features**: Personal task board with bulk actions, keyboard shortcuts (j/k navigate, x select, e edit)

### `/core/tasks/my-timesheet` — My Timesheet
- **Layout**: Custom (PageShell)
- **Features**: Weekly time grid, copy previous week, running timer, target progress bar, error state handling

### `/core/tasks/checklists` — Checklists
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `checklist`

### `/core/tasks/lists` — Task Lists
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `taskList`

### `/core/tasks/lists/[id]` — Task List Detail
- **Layout**: `DetailLayout` (CrudDetail)

### `/core/tasks/lists/[id]/edit` — Edit Task List
- **Layout**: `FormLayout`

### `/core/tasks/lists/new` — New Task List
- **Layout**: `FormLayout`

### `/core/tasks/sprints` — Sprints
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `sprint`

### `/core/tasks/timeline` — Timeline View
- **Layout**: Custom
- **Components**: `GanttView`
- **Features**: Gantt chart of tasks with dependencies

### `/core/tasks/workload` — Workload View
- **Layout**: Custom
- **Components**: `WorkloadView`
- **Features**: Team capacity heatmap

### `/core/inbox` — Inbox
- **Layout**: `SplitLayout`
- **Features**: Time-grouped notifications (Today, Yesterday, This Week, Older), KPI stats, keyboard shortcuts
- **Subpages**: All, Notifications, Approvals
- **Components**: `InboxItemRow`, `InboxItemDetail`

### `/core/inbox/notifications` — Notifications
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `notification`

### `/core/inbox/approvals` — Approvals
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `approval`
- **Features**: Approve/reject actions, bulk approve

### `/core/messages` — Messages
- **Layout**: `SplitLayout`
- **Features**: Thread list with inbox/starred/unread/archived tabs, search, message detail pane, compose with ⌘Enter, @mentions, attachments, record linking

### `/core/documents` — Documents
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `document`
- **Views**: Table, grid
- **Features**: Upload, download, preview, version history

### `/core/documents/[id]` — Document Detail
- **Layout**: `DocumentLayout`
- **Features**: Collaborative editing, version history, comments

### `/core/documents/[id]/edit` — Edit Document
- **Layout**: `DocumentLayout`

### `/core/documents/folders` — Folders
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `folder`

### `/core/documents/folder/[id]` — Folder Detail
- **Layout**: `DetailLayout`

### `/core/documents/folder/[id]/edit` — Edit Folder
- **Layout**: `FormLayout`

### `/core/documents/folder/new` — New Folder
- **Layout**: `FormLayout`

### `/core/documents/upload` — Upload Document
- **Layout**: `FormLayout`
- **Components**: `FileUpload` (drag-and-drop)

### `/core/documents/templates` — Document Templates
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `documentTemplate`

### `/core/documents/templates/catalog` — Template Library
- **Layout**: Custom
- **Components**: `TemplateCatalogBrowser`
- **Features**: 134 templates across 12 departments, department sidebar, category filters, search

### `/core/documents/templates/catalog/[id]` — Template Detail
- **Layout**: Custom
- **Components**: `TemplateDetailView`, `DocumentGenerator`
- **Tabs**: Generate (variable form + preview), Details (metadata), Customize (override fields)

### `/core/workflows` — Workflows
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `workflow`
- **Views**: Table, kanban

### `/core/workflows/[id]` — Workflow Detail
- **Layout**: `DetailLayout`
- **Tabs**: Overview, Steps, Runs, Settings

### `/core/workflows/[id]/edit` — Edit Workflow
- **Layout**: `CanvasLayout`
- **Components**: `WorkflowBuilder`, `WorkflowCanvas`, `NodePalette`, `NodePropertyPanel`
- **Features**: Visual drag-and-drop workflow builder

### `/core/workflows/[id]/runs` — Workflow Runs
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `workflowRun`
- **Components**: `WorkflowExecutionMonitor`

### `/core/workflows/new` — New Workflow
- **Layout**: `CanvasLayout`
- **Components**: `WorkflowBuilder`

### `/core/workflows/automations` — Automations
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `automationRule`

### `/core/workflows/catalog/[id]` — Workflow Catalog Detail
- **Layout**: Custom
- **Components**: `WorkflowCatalogHub`, `PluginCard`, `PluginCatalogFilters`

### `/core/workflows/triggers` — Triggers
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `workflowTrigger`

---

## Productions Module

> **Sidebar Section**: PRODUCTIONS | **Route Prefix**: `/productions`

### `/productions` — Productions Hub
- **Layout**: `DashboardLayout`
- **Features**: Real-time data (useEvents/useProjects/useBudgets), error state, drill-down nav cards
- **KPIs**: Active productions, upcoming events, budget utilization, crew assigned
- **Nav Cards**: Events, Projects, Stages, Activations, Build & Strike, Advancing, Compliance, Inspections, Punch Lists

### `/productions/events` — Events
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `event`
- **Views**: Table, calendar, timeline
- **Subpages**: All, Upcoming, Past, Draft

### `/productions/projects` — Projects
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `project`
- **Subpages**: All, Active, Planning, Completed
- **Views**: Table (default), kanban, calendar, timeline
- **Table Columns**: Name, Code, Client (relation→company), Status (badge), Start Date, End Date, Budget (currency), Progress (percentage)
- **Actions**: View, Duplicate, Update Status, Generate Document
- **CSV**: Export ✓ Import ✓

### `/productions/projects/[id]` — Project Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Tabs**: Overview, Tasks, Schedule (Gantt), Team, Budget, Time, Expenses, Documents, Invoices, Activity, Settings
- **Sidebar** (320px, collapsible):
  - Properties: status, client, start/end dates
  - Budget Health: budget, burned, margin
  - Quick Actions: create task, log time, submit expense, generate invoice
  - Recent Activity: last 5 entries
- **Overview Stats**: Budget (currency), Burned (relation-sum), Margin (percentage), Team (count)
- **Overview Blocks**: Description, Key Dates
- **Form Sections**: Basic Information (name, code, client, status), Timeline & Budget (dates, budget), Details (description)

### `/productions/projects/[id]/call-sheet` — Call Sheet Generator
- **Layout**: `WorkspaceLayout`
- **Tabs**: 6 tabs (General, Schedule, Crew, Logistics, Notes, Preview)
- **Features**: Sidebar checklist, PDF preview, save draft, export/print, share-to-crew (Web Share API)

### `/productions/projects/[id]/run-sheet` — Run Sheet View
- **Layout**: `WorkspaceLayout`
- **Features**: Live mode with cue advancement, department color coding, print view
- **Components**: `RunOfShow`, `ShowCallingView`

### `/productions/projects/[id]/settlement` — Settlement Worksheet
- **Layout**: `WorkspaceLayout`
- **Features**: Estimated vs actual comparison, variance calculation, approval workflow stepper

### `/productions/stages` — Stages
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `stage` (production)

### `/productions/activations` — Brand Activations
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `activation`

### `/productions/build-strike` — Build & Strike
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `buildStrikeSchedule`
- **Features**: Installation and restoration scheduling

### `/productions/advancing` — Advancing Hub
- **Layout**: Custom (PageShell)
- **Features**: Real-time data, conflict detection, QR scanner
- **Components**: `AvailabilityTimeline`, `ConflictPanel`, `CrewScheduler`, `ScannerModal`
- **Subpages**: Advances, Allotments, Approvals, Assignments, Activity, Riders, Tech Specs, Hospitality, Catering, Guest Lists

### `/productions/advancing/advances` — Advances
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `advancing`

### `/productions/advancing/allotments` — Allotments
- **Layout**: `ListLayout` (CrudList)

### `/productions/advancing/approvals` — Advancing Approvals
- **Layout**: `ListLayout` (CrudList)

### `/productions/advancing/assignments` — Assignments
- **Layout**: `ListLayout` (CrudList)

### `/productions/advancing/activity` — Advancing Activity
- **Layout**: Custom
- **Components**: `ActivityFeed`

### `/productions/advancing/riders` — Riders
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `rider`

### `/productions/advancing/tech-specs` — Tech Specs
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `techSpec`

### `/productions/advancing/hospitality` — Hospitality
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `hospitalityRequest`

### `/productions/advancing/catering` — Catering
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `catering`

### `/productions/advancing/guest-lists` — Guest Lists
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `guestList`

### `/productions/compliance` — Compliance Hub
- **Layout**: Custom
- **Nav Cards**: Permits, Licenses, Certificates, Insurance

### `/productions/compliance/permits` — Permits
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `permit`

### `/productions/compliance/licenses` — Licenses
- **Layout**: `ListLayout` (CrudList)

### `/productions/compliance/certificates` — Certificates
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `certificateOfInsurance`

### `/productions/compliance/insurance` — Insurance
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `insurance`

### `/productions/inspections` — Inspections
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `inspection`

### `/productions/punch-lists` — Punch Lists
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `punchList`

---

## Operations Module

> **Sidebar Section**: OPERATIONS | **Route Prefix**: `/operations`

### `/operations` — Operations Hub
- **Layout**: `DashboardLayout`
- **Nav Cards**: Events, Venues, Incidents, Work Orders, Comms, Shows, Runsheets, Resource Bookings, Daily Reports

### `/operations/events` — Live Events
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `event`
- **Views**: Table, calendar

### `/operations/events/[id]` — Event Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Tabs**: Overview, Runsheet, Crew, Talent, Incidents, Files, Activity

### `/operations/events/runsheets` — Runsheets
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `runsheet`

### `/operations/events/crew-calls` — Crew Calls
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `crewCall`

### `/operations/events/talent-bookings` — Talent Bookings
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `talentBooking`

### `/operations/venues` — Venues
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `venue`

### `/operations/venues/[id]` — Venue Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Tabs**: Overview, Floor Plans, Zones, Checkpoints, Stages, Events, Crew Requirements, Files, Activity

### `/operations/venues/floor-plans` — Floor Plans
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `floorPlan`

### `/operations/venues/zones` — Zones
- **Layout**: `ListLayout` (CrudList)

### `/operations/venues/checkpoints` — Checkpoints
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `checkpoint`

### `/operations/venues/stages` — Stages
- **Layout**: `ListLayout` (CrudList)

### `/operations/shows` — Shows
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `show`

### `/operations/shows/[id]` — Show Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Components**: `LiveShowCost`, `LiveClockWidget`

### `/operations/runsheets` — Runsheets
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `runsheet`

### `/operations/runsheets/[id]/show-mode` — Show Mode
- **Layout**: `WorkspaceLayout` (fullscreen)
- **Components**: `RunsheetShowMode`, `ShowCallingView`
- **Features**: Live cue advancement, department color coding, real-time collaboration

### `/operations/incidents` — Incidents
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `incident`

### `/operations/incidents/[id]` — Incident Detail
- **Layout**: `DetailLayout` (CrudDetail)

### `/operations/incidents/control-room` — Control Room
- **Layout**: Custom
- **Features**: Real-time incident monitoring dashboard

### `/operations/incidents/punch-lists` — Punch Lists
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `punchItem`

### `/operations/work-orders` — Work Orders
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `workOrder`

### `/operations/work-orders/[id]` — Work Order Detail
- **Layout**: `DetailLayout` (CrudDetail)

### `/operations/resource-bookings` — Resource Bookings
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `resourceBooking`
- **Components**: `ResourceBookingPanel`

### `/operations/daily-reports` — Daily Reports
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `dailyReport`

### `/operations/crew-checkins/kiosk` — Crew Check-In Kiosk
- **Layout**: Custom (fullscreen)
- **Components**: `CrewCheckinKiosk`
- **Features**: QR scan, geofence check, photo capture

### `/operations/comms` — Communications Hub
- **Layout**: Custom
- **Nav Cards**: Radio, Weather, Daily Reports

### `/operations/comms/radio` — Radio Channels
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `radioChannel`

### `/operations/comms/weather` — Weather
- **Layout**: Custom
- **Components**: `WeatherWidget`
- **Features**: OpenWeatherMap integration (env-gated)

### `/operations/comms/daily-reports` — Daily Reports
- **Layout**: `ListLayout` (CrudList)

### `/operations/workflows/builder` — Workflow Builder
- **Layout**: `CanvasLayout`
- **Components**: `WorkflowBuilder`

---

## People Module

> **Sidebar Section**: PEOPLE | **Route Prefix**: `/people`

### `/people` — People Hub
- **Layout**: `DashboardLayout`
- **Nav Cards**: 12 sub-module cards (Rosters, Recruitment, Scheduling, Training, Travel, Performance, Leave, Documents, Compliance, Analytics, Timekeeping, Org Chart)

### `/people/rosters` — Rosters
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `people`
- **Views**: Table, kanban
- **Subpages**: All, Active, Inactive

### `/people/rosters/[id]` — Person Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Tabs**: Overview, Projects, Tasks, Time, Credentials, Files, Activity
- **Sidebar**: Properties, Quick Actions, Recent Activity

### `/people/rosters/departments` — Departments
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `department`

### `/people/rosters/positions` — Positions
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `position`

### `/people/rosters/teams` — Teams
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `team`

### `/people/recruitment` — Recruitment Hub
- **Layout**: Custom
- **Nav Cards**: Candidates, Applications, Onboarding

### `/people/recruitment/candidates` — Candidates
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `candidate`

### `/people/recruitment/applications` — Applications
- **Layout**: `ListLayout` (CrudList)

### `/people/recruitment/onboarding` — Onboarding Templates
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `onboardingTemplate`

### `/people/scheduling` — Scheduling Hub
- **Layout**: Custom
- **Components**: `SmartRostering`
- **Nav Cards**: Availability, Shifts, Crew Calls, Timekeeping, Clock In/Out, Shift Swaps, Open Shifts

### `/people/scheduling/availability` — Availability
- **Layout**: `ListLayout` (CrudList)

### `/people/scheduling/shifts` — Shifts
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `shift`

### `/people/scheduling/crew-calls` — Crew Calls
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `crewCall`

### `/people/scheduling/timekeeping` — Timekeeping
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `timesheet`

### `/people/scheduling/clock` — Clock In/Out
- **Layout**: Custom
- **Components**: `TimeClock`
- **Features**: Clock in/out/break, geofence validation

### `/people/scheduling/shift-swaps` — Shift Swaps
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `shiftSwap`

### `/people/scheduling/open-shifts` — Open Shifts
- **Layout**: `ListLayout` (CrudList)

### `/people/training` — Training Hub
- **Layout**: Custom
- **Nav Cards**: Courses, Materials, Certifications, Compliance, Enrollments

### `/people/training/courses` — Courses
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `trainingCourse`

### `/people/training/materials` — Materials
- **Layout**: `ListLayout` (CrudList)

### `/people/training/certifications` — Certifications
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `certification`

### `/people/training/compliance` — Training Compliance
- **Layout**: `ListLayout` (CrudList)

### `/people/training/enrollments` — Enrollments
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `trainingAssignment`

### `/people/travel` — Travel Hub
- **Layout**: Custom
- **Features**: Fetches venues from Supabase, staff location map
- **Nav Cards**: Flights, Ground Transport, Accommodations, Bookings

### `/people/travel/flights` — Flights
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `flight`

### `/people/travel/ground-transport` — Ground Transport
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `groundTransport`

### `/people/travel/accommodations` — Accommodations
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `accommodation`

### `/people/travel/bookings` — Travel Bookings
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `travelRequest`

### `/people/performance` — Performance Hub
- **Layout**: Custom
- **Components**: `PerformanceReviewDashboard`
- **Nav Cards**: Reviews, Goals, Feedback

### `/people/performance/reviews` — Reviews
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `performanceReview`
- **Actions**: Start review → edit page, view → detail page

### `/people/performance/goals` — Goals
- **Layout**: `ListLayout` (CrudList)

### `/people/performance/feedback` — Feedback
- **Layout**: `ListLayout` (CrudList)

### `/people/leave` — Leave Management
- **Layout**: Custom (PageShell)
- **Components**: `LeaveCalendar`, `LeaveRequestForm`
- **Features**: Calendar view of leave, request submission, approval workflow

### `/people/timekeeping` — Timekeeping
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `timeEntry`
- **Features**: Clock in/out, timer, weekly grid

### `/people/documents` — People Documents
- **Layout**: `ListLayout` (CrudList)
- **Features**: Upload, download, delete via API

### `/people/compliance` — Compliance
- **Layout**: Custom
- **Components**: `CertificationDashboard`
- **Features**: Send reminders, export compliance report

### `/people/certifications` — Certifications
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `certification`

### `/people/analytics` — People Analytics
- **Layout**: Custom
- **Components**: `WorkforceAnalytics`
- **Features**: Headcount, turnover, diversity metrics, department breakdown

### `/people/org` — Org Chart
- **Layout**: Custom
- **Components**: `OrgChart`
- **Features**: Interactive tree, node click → person detail, export via print

### `/people/positions` — Positions
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `position`

### `/people/availability` — Availability
- **Layout**: `ListLayout` (CrudList)

### `/people/onboarding` — Onboarding
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `onboardingTemplate`

### `/people/portal` — Employee Portal
- **Layout**: Custom
- **Components**: `EmployeePortal`

---

## Assets Module

> **Sidebar Section**: ASSETS | **Route Prefix**: `/assets`

### `/assets` — Assets Hub
- **Layout**: `DashboardLayout`
- **Nav Cards**: 9 sub-module cards (Catalog, Inventory, Locations, Logistics, Reservations, Maintenance, Status, Warehouse, Deployment)
- **Components**: `AssetUtilizationDashboard`

### `/assets/catalog` — Equipment Catalog
- **Layout**: Custom
- **Entity**: `platformCatalogItem`
- **Features**: Uline-style equipment SSOT (what you OWN)
- **Nav Cards**: Categories, Inventory, Consumables

### `/assets/catalog/categories` — Catalog Categories
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `platformCatalogCategory`

### `/assets/catalog/inventory` — Catalog Inventory
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `platformCatalogItem`

### `/assets/catalog/consumables` — Consumables
- **Layout**: `ListLayout` (CrudList)

### `/assets/inventory` — Asset Inventory
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `asset`
- **Views**: Table, kanban
- **Tabs (detail)**: Overview, Maintenance, Reservations, Check In/Out, Depreciation, Warranty, Files, History
- **Sidebar (detail)**: Properties, Quick Actions, Recent Activity

### `/assets/inventory/[id]` — Asset Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Tabs**: Overview, Maintenance, Reservations, Check In/Out, Depreciation, Warranty, Files, History
- **Sidebar**: Properties, Quick Actions, Recent Activity

### `/assets/locations` — Locations Hub
- **Layout**: Custom
- **Nav Cards**: Warehouses, Staging Areas, Bins

### `/assets/locations/warehouses` — Warehouses
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `warehouseLocation`

### `/assets/locations/staging` — Staging Areas
- **Layout**: `ListLayout` (CrudList)

### `/assets/locations/bins` — Storage Bins
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `storageBin`

### `/assets/logistics` — Logistics Hub
- **Layout**: Custom
- **Nav Cards**: Shipments, Vehicles, Deployment, Advances

### `/assets/logistics/shipments` — Shipments
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `shipment`

### `/assets/logistics/vehicles` — Vehicles
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `vehicle`

### `/assets/logistics/deployment` — Deployment
- **Layout**: `ListLayout` (CrudList)

### `/assets/logistics/advances` — Logistics Advances
- **Layout**: `ListLayout` (CrudList)

### `/assets/reservations` — Reservations
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `reservation`

### `/assets/reservations/check` — Check In/Out
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `checkInOut`

### `/assets/reservations/transfers` — Transfers
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `assetTransfer`

### `/assets/maintenance` — Maintenance Hub
- **Layout**: Custom
- **Nav Cards**: Scheduled, Repairs, Service History

### `/assets/maintenance/scheduled` — Scheduled Maintenance
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `maintenance`

### `/assets/maintenance/repairs` — Repairs
- **Layout**: `ListLayout` (CrudList)

### `/assets/maintenance/history` — Service History
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `serviceHistory`

### `/assets/status` — Asset Status Hub
- **Layout**: Custom
- **Nav Cards**: Check, Service

### `/assets/status/check` — Status Check
- **Layout**: `ListLayout` (CrudList)

### `/assets/status/page` — Status Overview
- **Layout**: Custom

### `/assets/status/service` — Service Status
- **Layout**: `ListLayout` (CrudList)

### `/assets/warehouse` — Warehouse
- **Layout**: `ListLayout` (CrudList)

### `/assets/deployment` — Deployment
- **Layout**: `ListLayout` (CrudList)

### `/assets/advances` — Asset Advances
- **Layout**: `ListLayout` (CrudList)

---

## Business Module

> **Sidebar Section**: BUSINESS | **Route Prefix**: `/business`

### `/business` — Business Hub
- **Layout**: `DashboardLayout`
- **Components**: `PipelineStats`, `QuickAccessCard`
- **Nav Cards**: Pipeline, Companies, Contacts, Contracts, Products, Campaigns, Brand Kit, Proposals, Subscribers

### `/business/pipeline` — Pipeline Hub
- **Layout**: Custom
- **Components**: `PipelineBoard`, `PipelineStats`
- **Nav Cards**: Leads, Opportunities, Proposals, Activities, Forecast

### `/business/pipeline/leads` — Leads
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `lead`

### `/business/pipeline/opportunities` — Opportunities
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `deal`
- **Views**: Table, kanban (by stage)

### `/business/pipeline/opportunities/[id]` — Deal Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Tabs**: Overview, Venue Holds, Proposals, Contacts, Files, Comments, Activity
- **Sidebar**: Properties, Financial Summary, Quick Actions, Recent Activity
- **Actions**: Convert to project, update stage, generate proposal

### `/business/pipeline/proposals` — Proposals
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `proposal`

### `/business/pipeline/proposals/new` — New Proposal
- **Layout**: `FormLayout`
- **Components**: `ProposalBuilder`

### `/business/pipeline/activities` — Pipeline Activities
- **Layout**: `ListLayout` (CrudList)

### `/business/pipeline/forecast` — Revenue Forecast
- **Layout**: Custom
- **Charts**: Weighted Revenue by Month (BarChart), Revenue by Client (BarChart)
- **Features**: Actual vs weighted comparison

### `/business/companies` — Companies
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `company`
- **Tabs (detail)**: Overview, Contacts, Deals, Projects, Invoices, Files, Activity
- **Sidebar (detail)**: Properties, Quick Actions, Recent Activity

### `/business/companies/[id]` — Company Detail
- **Layout**: `DetailLayout` (CrudDetail)

### `/business/companies/contacts` — Company Contacts
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `contact`

### `/business/companies/contracts` — Contracts
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `contract`

### `/business/companies/vendors` — Vendors
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `vendor`

### `/business/companies/sponsors` — Sponsors
- **Layout**: `ListLayout` (CrudList)

### `/business/contacts` — Contacts
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `contact`
- **Tabs (detail)**: Overview, Deals, Invoices, Files, Comments, Activity
- **Sidebar (detail)**: Properties, Quick Actions, Recent Activity

### `/business/contacts/[id]` — Contact Detail
- **Layout**: `DetailLayout` (CrudDetail)

### `/business/contracts` — Contracts
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `contract`

### `/business/contracts/[id]` — Contract Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Actions**: Generate Document

### `/business/proposals` — Proposals
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `proposal`

### `/business/proposals/[id]` — Proposal Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Actions**: Generate Document

### `/business/subscribers` — Subscribers
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `subscriber`

### `/business/subscribers/[id]` — Subscriber Detail
- **Layout**: `DetailLayout` (CrudDetail)

### `/business/products` — Products & Services Hub
- **Layout**: Custom
- **Nav Cards**: Products, Services, Pricing, Packages

### `/business/products/list` — Products
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `product`

### `/business/products/services` — Services
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `servicePackage`

### `/business/products/pricing` — Pricing
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `priceList`

### `/business/products/packages` — Packages
- **Layout**: `ListLayout` (CrudList)

### `/business/campaigns` — Campaigns Hub
- **Layout**: Custom
- **Nav Cards**: Email, Content, Forms, Subscribers, Templates

### `/business/campaigns/email` — Email Campaigns
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `campaign`

### `/business/campaigns/content` — Content
- **Layout**: `ListLayout` (CrudList)

### `/business/campaigns/forms` — Forms
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `formTemplate`

### `/business/campaigns/subscribers` — Campaign Subscribers
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `subscriber`

### `/business/campaigns/templates` — Email Templates
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `emailTemplate`

### `/business/brand` — Brand Kit Hub
- **Layout**: Custom
- **Nav Cards**: Logos, Colors, Typography, Assets

### `/business/brand/logos` — Logos
- **Layout**: `ListLayout` (CrudList)

### `/business/brand/colors` — Colors
- **Layout**: Custom
- **Components**: `ColorPicker`

### `/business/brand/typography` — Typography
- **Layout**: `ListLayout` (CrudList)

### `/business/brand/assets` — Brand Assets
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `brandAsset`

---

## Finance Module

> **Sidebar Section**: FINANCE | **Route Prefix**: `/finance`

### `/finance` — Finance Hub
- **Layout**: `DashboardLayout`
- **Nav Cards**: 9 sub-pages (Dashboard, Budgets, Invoices, Quotes, Expenses, Payroll, Banking, Accounts, Reports)

### `/finance/dashboard` — Financial Dashboard
- **Layout**: `DashboardLayout`
- **Charts** (Recharts):
  - Revenue vs Expenses (grouped BarChart)
  - Profit by Client (horizontal BarChart)
  - Budget Health Distribution (donut PieChart)
  - Cash Flow Forecast (stacked AreaChart)
- **Components**: `CurrencyDisplay`, `MarginIndicator`, `VarianceIndicator`, `BudgetHealthBadge`

### `/finance/budgets` — Budgets
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `budget`
- **Tabs (detail)**: Overview, Line Items, Phases, Milestones, Expenses, Invoices, Files, Activity
- **Sidebar (detail)**: Properties, Budget Health, Quick Actions, Recent Activity
- **Subpages**: All, Active, Draft, Closed

### `/finance/budgets/[id]` — Budget Detail
- **Layout**: `DetailLayout` (CrudDetail)

### `/finance/budgets/line-items` — Budget Line Items
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `budgetLineItem`

### `/finance/budgets/procurement` — Procurement
- **Layout**: `ListLayout` (CrudList)

### `/finance/budgets/purchase-orders` — Purchase Orders
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `purchaseOrder`
- **Actions**: Approve, Receive, Auto-match to invoice

### `/finance/budgets/alerts` — Budget Alerts
- **Layout**: `ListLayout` (CrudList)
- **Components**: `BudgetAlertConfig`

### `/finance/invoices` — Invoices
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `invoice`
- **Subpages**: All, Draft, Sent, Partial, Paid, Overdue
- **Views**: Table (default), kanban (by status)
- **Table Columns**: Invoice #, Client (relation→company), Direction (badge), Total (currency), Paid (currency), Amount Due (currency), Status (badge), Issue Date, Due Date, Days Overdue
- **Actions**: View, Edit, Send, Mark Paid, Duplicate, Download PDF, Mark Overdue, Send Reminder, Receipt, Export, Create Credit Note, Generate Document
- **Bulk Actions**: Send Selected
- **Global Actions**: New Invoice, From Quote, From Milestone
- **Form Sections**: Invoice Details, Client, Project/Event, Financial, Dates, Notes

### `/finance/invoices/[id]` — Invoice Detail
- **Layout**: `DetailLayout` (CrudDetail)
- **Tabs**: Overview, Line Items, Payments, Files, Comments, Activity
- **Sidebar** (300px): Properties (status, type, direction, client, project), Financial (total, paid, due date), Recent Activity
- **Overview Stats**: Total (currency), Paid (currency), Amount Due (computed)
- **Overview Blocks**: Dates, Details, Notes

### `/finance/invoices/builder` — Invoice Builder
- **Layout**: `WorkspaceLayout`
- **Components**: `InvoiceGenerator`
- **Features**: Line item editor, totals/discounts, PDF preview, send action

### `/finance/invoices/generate` — Generate Invoice from Time
- **Layout**: Custom
- **Features**: Select time entries → generate invoice

### `/finance/invoices/overview` — Invoice Overview
- **Layout**: Custom (PageShell)
- **Features**: Summary stats, aging chart, recent invoices

### `/finance/invoices/line-items` — Invoice Line Items
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `invoiceLineItem`

### `/finance/invoices/payments` — Invoice Payments
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `payment`

### `/finance/invoices/credit-notes` — Credit Notes
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `creditNote`

### `/finance/quotes` — Quotes
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `quote`
- **Actions**: Convert to Invoice

### `/finance/quotes/[id]` — Quote Detail
- **Layout**: `DetailLayout` (CrudDetail)

### `/finance/recurring-invoices` — Recurring Invoices
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `recurringInvoice`
- **Components**: `RecurringInvoiceSetup`

### `/finance/recurring-invoices/[id]` — Recurring Invoice Detail
- **Layout**: `DetailLayout` (CrudDetail)

### `/finance/expenses` — Expenses
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `expense`
- **Actions**: Submit, Approve

### `/finance/expenses/receipts` — Receipts
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `receiptScan`

### `/finance/expenses/reimbursements` — Reimbursements
- **Layout**: `ListLayout` (CrudList)

### `/finance/expense-approvals` — Expense Approvals
- **Layout**: Custom (PageShell)
- **Components**: `ExpenseApprovalCard`
- **Actions**: Approve, Reject, Return, Bulk Approve

### `/finance/receipts` — Receipt Scans
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `receiptScan`

### `/finance/payments` — Payments Hub
- **Layout**: Custom
- **Nav Cards**: Incoming, Outgoing

### `/finance/payments/incoming` — Incoming Payments
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `payment`

### `/finance/payments/outgoing` — Outgoing Payments
- **Layout**: `ListLayout` (CrudList)

### `/finance/payroll` — Payroll
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `payrollRun`
- **Actions**: Approve, Process

### `/finance/payroll/stubs` — Pay Stubs
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `payStub`

### `/finance/payroll/rates` — Pay Rates
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `payrollRate`

### `/finance/payroll/deductions` — Deductions
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `payrollDeduction`

### `/finance/banking` — Banking
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `bankConnection`
- **Components**: `BankReconciliation`

### `/finance/accounts` — Accounts Hub
- **Layout**: Custom
- **Nav Cards**: GL, Bank, Transactions, Reconciliation

### `/finance/accounts/gl` — General Ledger
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `chartOfAccounts`

### `/finance/accounts/bank` — Bank Accounts
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `bankAccount`

### `/finance/accounts/transactions` — Transactions
- **Layout**: `ListLayout` (CrudList)
- **Components**: `TransactionFeed`

### `/finance/accounts/reconciliation` — Reconciliation
- **Layout**: Custom
- **Components**: `BankReconciliation`

### `/finance/rate-cards` — Rate Cards
- **Layout**: `ListLayout` (CrudList)
- **Components**: `RateCardEditor`

### `/finance/procurement` — Procurement
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `purchaseOrder`

### `/finance/reports` — Financial Reports Hub
- **Layout**: Custom
- **Nav Cards**: P&L, Cash Flow, AR/AP

### `/finance/reports/pnl` — Profit & Loss
- **Layout**: Custom
- **Components**: `ReportsTemplate`

### `/finance/reports/cash-flow` — Cash Flow
- **Layout**: Custom
- **Components**: `CashFlowChart`

### `/finance/reports/ar-ap` — AR/AP Aging
- **Layout**: Custom

### `/finance/settings/reminders` — Invoice Reminders
- **Layout**: `SettingsLayout`
- **Entity**: `reminderTemplate`

---

## Analytics Module

> **Route Prefix**: `/analytics`

### `/analytics` — Analytics Hub
- **Layout**: `DashboardLayout`
- **Nav Cards**: Dashboards, Reports, AI Builder, Scenarios, Scheduled, Hiring, Utilization, Sales Performance, Predictive

### `/analytics/dashboards` — Dashboards
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `dashboard`

### `/analytics/dashboards/builder` — Dashboard Builder
- **Layout**: `CanvasLayout`
- **Components**: `DashboardGrid`
- **Features**: Drag-and-drop widget placement

### `/analytics/reports` — Reports
- **Layout**: Custom
- **Components**: `ReportsTemplate`, `ReportTemplateLibrary`

### `/analytics/reports/builder` — Report Builder
- **Layout**: Custom
- **Components**: `ReportViewer`, `ReportChart`

### `/analytics/reports/ai` — AI Report Builder
- **Layout**: Custom
- **Components**: `AiReportBuilder`
- **Features**: Natural language → report generation, save to schedules

### `/analytics/reports/templates/catalog` — Report Template Catalog
- **Layout**: Custom
- **Components**: `ReportTemplateCatalogBrowser`
- **Features**: 197 templates across 12 departments

### `/analytics/reports/templates/catalog/[id]` — Report Template Detail
- **Layout**: Custom
- **Components**: `ReportTemplateDetailView`

### `/analytics/scenarios` — Scenario Builder
- **Layout**: Custom
- **Components**: `ScenarioBuilder`
- **Features**: What-if analysis, save scenarios

### `/analytics/scheduled` — Scheduled Reports
- **Layout**: `ListLayout` (CrudList)

### `/analytics/hiring` — Hiring Analytics
- **Layout**: Custom
- **Features**: Hiring pipeline metrics, time-to-hire, source effectiveness

### `/analytics/utilization` — Utilization
- **Layout**: Custom
- **Features**: Resource utilization rates, billable vs non-billable

### `/analytics/sales-performance` — Sales Performance
- **Layout**: Custom
- **Features**: Revenue metrics, conversion rates, pipeline velocity

### `/analytics/predictive` — Predictive Analytics
- **Layout**: Custom
- **Features**: ML-based forecasting, trend analysis

---

## Network Module

> **Access**: Header/profile menu (not sidebar) | **Route Prefix**: `/network`

### `/network/feed` — Activity Feed
- **Layout**: Custom
- **Features**: Social-style activity stream

### `/network/messages` — Messages
- **Layout**: `SplitLayout`

### `/network/messages/[id]` — Message Thread
- **Layout**: `SplitLayout`

### `/network/connections` — Connections
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `connection`
- **CRUD Pages**: List, Detail (`[id]`), Edit (`[id]/edit`), New

### `/network/discover` — Discover People
- **Layout**: Custom

### `/network/discussions` — Discussions
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `discussion`
- **CRUD Pages**: List, Detail (`[id]`), Edit (`[id]/edit`), New
- **Components**: `CommentThread`, `MentionInput`

### `/network/marketplace` — Marketplace
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `marketplace`
- **CRUD Pages**: List, Detail (`[id]`), Edit (`[id]/edit`), New

### `/network/opportunities` — Opportunities
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `opportunity`
- **CRUD Pages**: List, Detail (`[id]`), Edit (`[id]/edit`), New

### `/network/showcase` — Showcase
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `showcase`
- **CRUD Pages**: List, Detail (`[id]`), Edit (`[id]/edit`), New

### `/network/challenges` — Challenges
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `challenge`
- **CRUD Pages**: List, Detail (`[id]`), Edit (`[id]/edit`), New

### `/network/profiles` — Profiles
- **Layout**: `ListLayout` (CrudList)
- **Entity**: `publicProfile`

### `/network/profiles/[id]` — Profile Detail
- **Layout**: `DetailLayout`
- **Components**: `LifeStreamProfile`, `HolographicDirectory`

### `/network/leaderboard` — Leaderboard
- **Layout**: Custom
- **Entity**: `gamification`

### `/network/badges` — Badges
- **Layout**: `ListLayout` (CrudList)

---

## Account & Settings

> **Layout**: `SettingsLayout` (sidebar nav + content) | **Route Prefix**: `/account`

### `/account/profile` — My Profile
- **Layout**: `SettingsLayout`
- **Tabs**: Personal Info, Notifications, Connected Accounts, Preferences
- **Form Fields**: First name, last name, email, job title, bio, department
- **Components**: `AvatarUpload`
- **Features**: Notification channel toggles, calendar/Slack/Teams integrations, theme/timezone/date format/currency settings

### `/account/organization` — Organization
- **Layout**: `SettingsLayout`
- **Form Fields**: Organization name, industry, company size, logo
- **Components**: `AvatarUpload` (org logo)

### `/account/billing` — Billing
- **Layout**: `SettingsLayout`
- **Features**: Subscription plan, payment method, invoice history

### `/account/security` — Security
- **Layout**: `SettingsLayout`
- **Sections**:
  - Password change form
  - MFA enrollment (full TOTP flow with QR code, `InputOTP` verification)
  - Active sessions list with revoke
  - Danger zone (delete account)

### `/account/privacy` — Privacy
- **Layout**: `SettingsLayout`
- **Sections**:
  - Consent management (4 categories)
  - Data export download (GDPR Art 20)
  - Data deletion request (GDPR Art 17, 30-day cooling-off)

### `/account/history` — Activity History
- **Layout**: `SettingsLayout`
- **Features**: Full activity log with 12+ entry types, filterable by module and action type, searchable, color-coded action icons

### `/account/audit-log` — Audit Log
- **Layout**: `SettingsLayout`
- **Features**: Filterable by action/category/severity/actor/target/date range, PDF export

### `/account/resources` — Resources
- **Layout**: `SettingsLayout`
- **Content**: Help docs, API reference links

### `/account/platform` — Platform Settings
- **Layout**: `SettingsLayout`
- **Features**: Platform-wide configuration, saves to `/api/settings/platform`

### `/account/sandbox` — Sandbox
- **Layout**: `SettingsLayout`
- **Features**: Development/testing environment

### `/account/support` — Support
- **Layout**: `SettingsLayout`
- **Features**: Support ticket submission, FAQ

### `/account/settings/client-portal` — Client Portal Settings
- **Layout**: `SettingsLayout`
- **Features**: Configure client portal access, branding, permissions

### `/account/settings/desktop-timer` — Desktop Timer Settings
- **Layout**: `SettingsLayout`
- **Features**: Timer preferences, idle detection, auto-stop rules

---

## Shared UI Layer

### Shell Components

| Component | Location | Description |
|---|---|---|
| `AppShell` | `components/layout/app-shell.tsx` | Main app wrapper: sidebar + top bar + main content area + skip-nav |
| `Sidebar` | `components/layout/sidebar.tsx` | Collapsible sidebar with 7 module sections, mobile Sheet drawer |
| `TopBar` | `components/layout/top-bar.tsx` | Search, notifications, inbox, settings, help, language, theme toggle, org switcher, hamburger (mobile) |
| `PageShell` | `components/common/page-shell.tsx` | Standardized page header with breadcrumbs, title, actions |

### CRUD Pipeline

| Component | Description |
|---|---|
| `CrudList` | Schema-driven list page: subpage tabs, search, filters, bulk actions, CSV import/export |
| `CrudDetail` | Schema-driven detail page: tabs, sidebar, overview stats, actions |
| `DynamicForm` | Schema-driven form: react-hook-form + Zod validation, sectioned fields |
| `TabRenderer` | Renders detail tabs: Activity, Comments, Files (with drag-and-drop upload) |
| `SidebarRenderer` | Renders detail sidebar: stats, quick-actions, activity, related, presence |
| `ViewRenderer` | Routes data to correct view component (table, kanban, calendar, etc.) |

### Dashboard Widgets (14)

`QuickStatsWidget` · `TodayScheduleWidget` · `MyTasksWidget` · `RecentActivityWidget` · `InboxSummaryWidget` · `ActiveEventsWidget` · `CrewStatusWidget` · `ProjectProgressWidget` · `SetupChecklistWidget` · `QuickActionsWidget` · `QuickActionsEditor` · `MetricsWidget` · `UpcomingTasksWidget`

### Production Widgets (7)

`ActiveProductionCard` · `CurfewCountdown` · `CurfewCountdownWidget` · `EmergencyAlert` · `LiveClockWidget` · `LiveShowCost` · `WeatherWidget`

### Financial Components

`CurrencyDisplay` · `MarginIndicator` · `VarianceIndicator` · `BudgetHealthBadge` · `AgingBadge` · `PhaseStepperWidget` · `CashFlowChart` · `TransactionFeed` · `InvoiceGenerator` · `RecurringInvoiceSetup` · `QuoteToInvoiceConverter` · `PaymentLinkButton` · `BankReconciliation` · `ExpenseApprovalCard` · `RateCardEditor` · `BudgetAlertConfig`

### Realtime Components

`ActivityFeed` · `CommentThread` · `MentionInput` · `PresenceIndicator`

### State Components

`AsyncStates` (loading/error/empty) · `ContextualEmptyState` · `ErrorBoundary` · `Skeleton`

### Template Components (Page Patterns)

`AuthTemplate` · `DashboardTemplate` · `FormTemplate` · `ReportsTemplate` · `SettingsTemplate` · `WizardTemplate`

---

## API Routes

> **Total**: 322 routes | **Guard**: `requirePolicy` (RBAC) | **Envelope**: `apiSuccess`/`apiPaginated`/`apiError`

### Generic Entity CRUD (2 routes, handles all 198 entities)
- `GET/POST /api/[entity]` — List + create with org-scoping, Zod validation, pagination, field projection
- `GET/PATCH/DELETE /api/[entity]/[id]` — Read + update + delete with state machine enforcement
- `POST /api/[entity]/batch` — Bulk operations

### Core
- `/api/activity` — Activity feed
- `/api/comments` — Comments (GET + POST)
- `/api/files` — File list
- `/api/files/upload` — File upload (FormData → Supabase Storage)
- `/api/files/[id]` — File delete
- `/api/dashboard-layouts` — Dashboard widget layouts (GET + POST)
- `/api/clock-entries` — Clock in/out/break
- `/api/notifications/send-reminder` — Send reminders

### Auth & Account
- `/auth/callback` — OAuth callback (Supabase Auth, outside `/api/`)
- `/api/account/sessions` — Session list
- `/api/account/sessions/[id]` — Session revoke
- `/api/account/preferences` — Preference cascade (GET + PUT)
- `/api/onboarding/account-types` — Account type list
- `/api/onboarding/initialize` — Initialize onboarding
- `/api/onboarding/complete` — Mark onboarding done
- `/api/onboarding/state` — Onboarding progress
- `/api/onboarding/step` — Step completion

### Privacy & Compliance
- `/api/privacy/consent` — Cookie consent (GET + POST)
- `/api/privacy/export` — GDPR data export
- `/api/privacy/delete-request` — Data deletion request

### Finance
- `/api/invoices/[id]/send` — Send invoice email
- `/api/invoices/[id]/mark-overdue` — Mark overdue
- `/api/invoices/[id]/mark-paid` — Mark paid
- `/api/invoices/[id]/reminders` — Send payment reminder
- `/api/invoices/[id]/receipt` — Generate receipt
- `/api/invoices/[id]/export` — Export invoice
- `/api/invoices/[id]/pdf` — Generate PDF
- `/api/invoices/generate-from-time` — Time → invoice
- `/api/invoices/[id]/payment-status` — Payment status check
- `/api/quotes/[id]/convert-to-invoice` — Quote → invoice
- `/api/recurring-invoices/[id]/generate` — Generate from recurring
- `/api/expenses/[id]/approve` — Approve expense
- `/api/expenses/[id]/submit` — Submit expense
- `/api/expense-approval-requests` — Approval workflow (GET + POST)
- `/api/expense-approval-requests/approve` — Approve
- `/api/expense-approval-requests/reject` — Reject
- `/api/expense-approval-requests/return` — Return for revision
- `/api/expense-approval-requests/bulk-approve` — Bulk approve
- `/api/budgets/[id]/alerts` — Budget alerts
- `/api/budget-alerts/check` — Budget alert checker (cron + manual)
- `/api/purchase-orders/[id]/approve` — Approve PO
- `/api/purchase-orders/[id]/receive` — Receive PO
- `/api/purchase-orders/auto-match` — PO-to-invoice matching
- `/api/payroll-runs/[id]/approve` — Approve payroll
- `/api/payroll-runs/[id]/process` — Process payroll
- `/api/settlements/[id]/generate-invoice` — Settlement → invoice
- `/api/rate-cards` — Rate cards (GET + POST)
- `/api/currencies` — Currency list

### Productions & Operations
- `/api/projects/[id]/duplicate` — Duplicate project
- `/api/projects/[id]/status` — Update project status
- `/api/projects/[id]/call-sheet` — Call sheet (GET + POST)
- `/api/projects/[id]/show-cost` — Real-time show cost
- `/api/projects/[id]/forecast` — Project forecast
- `/api/crew/per-diem` — Per diem calculation
- `/api/crew/[id]/travel-estimate` — Travel time estimate
- `/api/crew/offers/[id]/respond` — Crew offer response
- `/api/crew-assignments/[id]/checkout` — Crew checkout
- `/api/venues/[id]/check-availability` — Venue availability
- `/api/venues/[id]/populate-crew` — Auto-populate crew
- `/api/emergency-alerts` — Emergency alerts
- `/api/geofences/check` — Geofence distance check

### People
- `/api/timesheets/[id]/submit` — Submit timesheet
- `/api/timesheets/[id]/approve` — Approve timesheet
- `/api/time-entries/[id]/approve` — Approve time entry
- `/api/time-entries/copy-week` — Copy previous week
- `/api/timer-sessions/[id]/stop` — Stop timer
- `/api/timer-sessions/[id]/resume` — Resume timer
- `/api/timer-sessions/[id]/convert` — Convert to time entry
- `/api/leave-requests/[id]/reject` — Reject leave
- `/api/shift-swap-requests/[id]/approve` — Approve shift swap
- `/api/performance-reviews/[id]/submit` — Submit review
- `/api/performance-reviews/[id]/complete` — Complete review
- `/api/certifications/summary` — Compliance stats
- `/api/certifications/send-reminder` — Send renewal reminders
- `/api/certification-alerts` — Expiring/expired certs
- `/api/employee-certifications` — List by employee/status

### Business & CRM
- `/api/deals/[id]/convert` — Deal → project conversion (RPC transaction)
- `/api/exhibitors/[id]/confirm` — Confirm exhibitor
- `/api/email_sequences/[id]/activate` — Activate sequence
- `/api/email_sequences/[id]/pause` — Pause sequence
- `/api/emails/send` — Send email
- `/api/promo-codes/validate` — Validate promo code
- `/api/challenges/[id]/join` — Join challenge
- `/api/connections/[id]/accept` — Accept connection
- `/api/connections/[id]/decline` — Decline connection

### Reports & Analytics
- `/api/reports/execute` — Execute report
- `/api/reports/ai-generate` — AI report generation
- `/api/reports/schedules` — Report schedules
- `/api/reports/utilization` — Utilization report
- `/api/kpis/track` — KPI tracking

### Document & Report Templates
- `/api/document-templates/catalog` — Template catalog (GET)
- `/api/document-templates/catalog/[id]` — Template detail
- `/api/document-templates/instances` — Template instances (GET + POST)
- `/api/document-templates/generate` — Generate document
- `/api/document-templates/outputs` — Generated outputs
- `/api/document-templates/outputs/[id]` — Output detail + actions

### CSV Import/Export
- `/api/csv/[entity]/export` — CSV export (streaming with BOM)
- `/api/csv/[entity]/template` — Import template download
- `/api/csv/[entity]/validate` — Upload + validate + auto-map
- `/api/csv/[entity]/confirm` — Process import with duplicate strategy

### Settings & System
- `/api/settings/platform` — Platform settings (GET + PUT)
- `/api/settings/desktop-timer` — Timer settings (GET + PUT)
- `/api/settings/client-portal` — Client portal settings (GET + PUT)
- `/api/client-portal/access` — Public client portal access
- `/api/integrations` — OAuth integrations
- `/api/billing/subscription` — Current subscription
- `/api/invitations/batch` — Batch invite users
- `/api/email-templates` — Email template list
- `/api/v1/audit` — Audit log (public API v1)
- `/api/v1/notifications` — Notifications (public API v1)
- `/api/system/onboarding-audit` — 10-check wire verification
- `/api/health` — Health check

### Webhooks
- `/api/webhooks/stripe` — Stripe webhook handler
- `/api/webhooks/test` — Test webhook delivery

---

## Summary Statistics

| Metric | Count |
|---|---|
| **Total Pages** | 340 |
| **CrudList Pages** | ~175 |
| **CrudDetail Pages** | ~30 |
| **Hub/Dashboard Pages** | ~25 |
| **Custom/Workspace Pages** | ~20 |
| **Form Pages** | ~15 |
| **Auth Pages** | 9 |
| **Onboarding Pages** | 8 |
| **Public Pages** | 6 |
| **Account/Settings Pages** | 13 |
| **Network CRUD Pages** | ~40 |
| **API Routes** | 322 |
| **Entity Schemas** | 198 |
| **Layout Templates** | 12 |
| **Design System Primitives** | 55 |
| **Form Field Types** | 16 |
| **Data View Types** | 10 |
| **Dashboard Widgets** | 14 |
| **Shared Modals/Dialogs** | 12 |
| **Sidebar Modules** | 7 + Network |
