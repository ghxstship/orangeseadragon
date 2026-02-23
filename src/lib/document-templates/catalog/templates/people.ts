import type { DocumentTemplateDefinition } from '../template-registry';

const defaultLayout = {
  pageSize: 'letter' as const, orientation: 'portrait' as const,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  header: true, footer: true, pageNumbers: true,
};
const noApproval = { required: false, approverRoles: [], requiredApprovals: 0 };
const hrApproval = { required: true, approverRoles: ['hr_manager', 'admin'], requiredApprovals: 1 };

function s(key: string, label: string, required = true, lockable = true) {
  return { key, label, required, lockable, contentType: 'richtext' as const, defaultContent: `<p>[${label} content]</p>` };
}
function v(key: string, label: string, type: 'text' | 'date' | 'number' | 'currency' | 'entity_ref' = 'text', required = true) {
  return { key, label, type, required, lockable: false };
}

export const peopleTemplates: DocumentTemplateDefinition[] = [
  {
    id: 'offer-letter', catalogNumber: 43, slug: 'people/offer-letter',
    name: 'Offer Letter', description: 'Employment offer letter with compensation and start date.',
    department: 'people', team: 'Recruitment', category: 'letter',
    tags: ['offer', 'recruitment', 'hiring'], icon: 'Mail',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: ['candidate'],
    contentSchema: {
      sections: [s('header', 'Letter Header'), s('greeting', 'Greeting'), s('position_details', 'Position Details'), s('compensation', 'Compensation & Benefits'), s('conditions', 'Conditions of Employment'), s('acceptance', 'Acceptance Block'), s('closing', 'Closing')],
      variables: [v('candidate_name', 'Candidate Name'), v('position_title', 'Position Title'), v('department', 'Department'), v('start_date', 'Start Date', 'date'), v('salary', 'Annual Salary', 'currency'), v('manager_name', 'Reporting Manager'), v('offer_expiry', 'Offer Expiry Date', 'date')],
      layout: defaultLayout,
    },
    approvalConfig: hrApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'employment-contract', catalogNumber: 44, slug: 'people/employment-contract',
    name: 'Employment Contract', description: 'Full employment agreement with terms and conditions.',
    department: 'people', team: 'HR Admin', category: 'contract',
    tags: ['employment', 'contract', 'agreement'], icon: 'FileCheck',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['employee_profile'],
    contentSchema: {
      sections: [s('header', 'Contract Header'), s('parties', 'Parties'), s('position', 'Position & Duties'), s('compensation', 'Compensation'), s('benefits', 'Benefits'), s('working_hours', 'Working Hours'), s('leave', 'Leave Entitlements'), s('termination', 'Termination Clause'), s('confidentiality', 'Confidentiality'), s('signatures', 'Signatures')],
      variables: [v('employee_name', 'Employee Name'), v('position_title', 'Position'), v('start_date', 'Start Date', 'date'), v('salary', 'Salary', 'currency'), v('probation_period', 'Probation Period'), v('notice_period', 'Notice Period')],
      layout: defaultLayout,
    },
    approvalConfig: hrApproval, estimatedPages: 6, industryRelevance: ['all'],
  },
  {
    id: 'contractor-agreement', catalogNumber: 45, slug: 'people/contractor-agreement',
    name: 'Contractor Agreement', description: 'Independent contractor service agreement.',
    department: 'people', team: 'HR Admin', category: 'agreement',
    tags: ['contractor', 'independent', 'agreement'], icon: 'FileSignature',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['employee_profile'],
    contentSchema: {
      sections: [s('header', 'Agreement Header'), s('parties', 'Parties'), s('services', 'Services'), s('compensation', 'Compensation'), s('term', 'Term & Termination'), s('ip_ownership', 'IP Ownership'), s('confidentiality', 'Confidentiality'), s('indemnification', 'Indemnification'), s('signatures', 'Signatures')],
      variables: [v('contractor_name', 'Contractor Name'), v('company_name', 'Company'), v('start_date', 'Start Date', 'date'), v('end_date', 'End Date', 'date'), v('rate', 'Rate', 'currency'), v('rate_type', 'Rate Type (hourly/daily/project)')],
      layout: defaultLayout,
    },
    approvalConfig: hrApproval, estimatedPages: 4, industryRelevance: ['all'],
  },
  {
    id: 'nda-confidentiality', catalogNumber: 46, slug: 'people/nda',
    name: 'NDA / Confidentiality Agreement', description: 'Non-disclosure and confidentiality agreement.',
    department: 'people', team: 'Legal/HR', category: 'agreement',
    tags: ['nda', 'confidentiality', 'non-disclosure'], icon: 'Lock',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['employee_profile', 'deal'],
    contentSchema: {
      sections: [s('header', 'NDA Header'), s('parties', 'Parties'), s('definition', 'Definition of Confidential Information'), s('obligations', 'Obligations'), s('exclusions', 'Exclusions'), s('term', 'Term'), s('remedies', 'Remedies'), s('signatures', 'Signatures')],
      variables: [v('party_name', 'Receiving Party Name'), v('effective_date', 'Effective Date', 'date'), v('term_years', 'Term (years)', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: hrApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
  {
    id: 'onboarding-checklist', catalogNumber: 47, slug: 'people/onboarding-checklist',
    name: 'Onboarding Checklist', description: 'New hire onboarding checklist with tasks and deadlines.',
    department: 'people', team: 'Onboarding', category: 'checklist',
    tags: ['onboarding', 'checklist', 'new-hire'], icon: 'ClipboardList',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['onboarding_instance'],
    contentSchema: {
      sections: [s('pre_arrival', 'Pre-Arrival Tasks'), s('day_one', 'Day One'), s('first_week', 'First Week'), s('first_month', 'First Month'), s('equipment', 'Equipment & Access'), s('training', 'Training Schedule')],
      variables: [v('employee_name', 'Employee Name'), v('position', 'Position'), v('start_date', 'Start Date', 'date'), v('manager', 'Manager'), v('buddy', 'Onboarding Buddy', 'text', false)],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'offboarding-checklist', catalogNumber: 48, slug: 'people/offboarding-checklist',
    name: 'Offboarding Checklist', description: 'Employee departure checklist for asset return and access revocation.',
    department: 'people', team: 'Offboarding', category: 'checklist',
    tags: ['offboarding', 'departure', 'checklist'], icon: 'UserMinus',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['offboarding_instance'],
    contentSchema: {
      sections: [s('overview', 'Departure Overview'), s('asset_return', 'Asset Return'), s('access_revocation', 'Access Revocation'), s('knowledge_transfer', 'Knowledge Transfer'), s('exit_interview', 'Exit Interview'), s('final_pay', 'Final Pay & Benefits')],
      variables: [v('employee_name', 'Employee Name'), v('last_day', 'Last Working Day', 'date'), v('manager', 'Manager'), v('reason', 'Departure Reason')],
      layout: defaultLayout,
    },
    approvalConfig: hrApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'performance-review-form', catalogNumber: 49, slug: 'people/performance-review',
    name: 'Performance Review Form', description: 'Structured performance evaluation form.',
    department: 'people', team: 'Performance', category: 'form',
    tags: ['performance', 'review', 'evaluation'], icon: 'Star',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['performance_review'],
    contentSchema: {
      sections: [s('header', 'Review Header'), s('goals', 'Goals & Objectives'), s('achievements', 'Key Achievements'), s('competencies', 'Competency Ratings'), s('development', 'Development Areas'), s('goals_next', 'Goals for Next Period'), s('signatures', 'Signatures')],
      variables: [v('employee_name', 'Employee'), v('reviewer_name', 'Reviewer'), v('review_period', 'Review Period'), v('overall_rating', 'Overall Rating')],
      layout: defaultLayout,
    },
    approvalConfig: hrApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
  {
    id: 'disciplinary-notice', catalogNumber: 50, slug: 'people/disciplinary-notice',
    name: 'Disciplinary Notice', description: 'Formal disciplinary action notice.',
    department: 'people', team: 'Employee Relations', category: 'notice',
    tags: ['disciplinary', 'notice', 'warning'], icon: 'AlertOctagon',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['employee_profile'],
    contentSchema: {
      sections: [s('header', 'Notice Header'), s('details', 'Incident Details'), s('policy_violation', 'Policy Violation'), s('corrective_action', 'Required Corrective Action'), s('consequences', 'Consequences'), s('acknowledgment', 'Employee Acknowledgment')],
      variables: [v('employee_name', 'Employee'), v('notice_date', 'Date', 'date'), v('notice_level', 'Level (verbal/written/final)'), v('incident_date', 'Incident Date', 'date')],
      layout: defaultLayout,
    },
    approvalConfig: hrApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'termination-letter', catalogNumber: 51, slug: 'people/termination-letter',
    name: 'Termination Letter', description: 'Employment termination notification letter.',
    department: 'people', team: 'HR Admin', category: 'letter',
    tags: ['termination', 'dismissal', 'separation'], icon: 'UserX',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['employee_profile'],
    contentSchema: {
      sections: [s('header', 'Letter Header'), s('notification', 'Termination Notification'), s('effective_date', 'Effective Date & Details'), s('final_pay', 'Final Pay & Benefits'), s('return_property', 'Return of Property'), s('post_employment', 'Post-Employment Obligations')],
      variables: [v('employee_name', 'Employee'), v('termination_date', 'Termination Date', 'date'), v('reason', 'Reason'), v('final_pay_date', 'Final Pay Date', 'date')],
      layout: defaultLayout,
    },
    approvalConfig: { required: true, approverRoles: ['hr_manager', 'legal', 'admin'], requiredApprovals: 2 },
    estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'reference-letter', catalogNumber: 52, slug: 'people/reference-letter',
    name: 'Reference Letter', description: 'Employment reference or recommendation letter.',
    department: 'people', team: 'HR Admin', category: 'letter',
    tags: ['reference', 'recommendation', 'letter'], icon: 'Award',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['employee_profile'],
    contentSchema: {
      sections: [s('header', 'Letter Header'), s('introduction', 'Introduction'), s('employment_details', 'Employment Details'), s('performance', 'Performance & Qualities'), s('recommendation', 'Recommendation'), s('closing', 'Closing')],
      variables: [v('employee_name', 'Employee'), v('position', 'Position Held'), v('employment_start', 'Employment Start', 'date'), v('employment_end', 'Employment End', 'date'), v('author_name', 'Author Name'), v('author_title', 'Author Title')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'leave-request-form', catalogNumber: 53, slug: 'people/leave-request',
    name: 'Leave Request Form', description: 'Employee leave/time-off request form.',
    department: 'people', team: 'Leave Mgmt', category: 'form',
    tags: ['leave', 'time-off', 'request', 'vacation'], icon: 'CalendarOff',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['leave_request'],
    contentSchema: {
      sections: [s('header', 'Request Header'), s('leave_details', 'Leave Details'), s('coverage', 'Coverage Plan'), s('approval', 'Approval')],
      variables: [v('employee_name', 'Employee'), v('leave_type', 'Leave Type'), v('start_date', 'Start Date', 'date'), v('end_date', 'End Date', 'date'), v('total_days', 'Total Days', 'number'), v('reason', 'Reason', 'text', false)],
      layout: defaultLayout,
    },
    approvalConfig: { required: true, approverRoles: ['manager', 'admin'], requiredApprovals: 1 },
    estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'training-completion-certificate', catalogNumber: 54, slug: 'people/training-certificate',
    name: 'Training Completion Certificate', description: 'Certificate of training or course completion.',
    department: 'people', team: 'Learning & Dev', category: 'certificate',
    tags: ['training', 'certificate', 'completion'], icon: 'GraduationCap',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['training'],
    contentSchema: {
      sections: [s('header', 'Certificate Header'), s('body', 'Certificate Body'), s('details', 'Training Details'), s('signatures', 'Authorized Signatures')],
      variables: [v('employee_name', 'Employee'), v('course_name', 'Course Name'), v('completion_date', 'Completion Date', 'date'), v('instructor', 'Instructor', 'text', false), v('hours', 'Training Hours', 'number', false)],
      layout: { ...defaultLayout, orientation: 'landscape' as const },
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'crew-deal-memo', catalogNumber: 55, slug: 'people/crew-deal-memo',
    name: 'Crew Deal Memo', description: 'Short-form crew engagement agreement with rates and terms.',
    department: 'people', team: 'Crew Mgmt', category: 'agreement',
    tags: ['crew', 'deal-memo', 'engagement', 'rates'], icon: 'FileText',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['crew_rate_card'],
    contentSchema: {
      sections: [s('header', 'Deal Memo Header'), s('engagement', 'Engagement Details'), s('compensation', 'Compensation'), s('terms', 'Terms & Conditions'), s('signatures', 'Signatures')],
      variables: [v('crew_member', 'Crew Member'), v('position', 'Position'), v('project_name', 'Project'), v('start_date', 'Start Date', 'date'), v('end_date', 'End Date', 'date'), v('day_rate', 'Day Rate', 'currency'), v('overtime_rate', 'Overtime Rate', 'currency', false)],
      layout: defaultLayout,
    },
    approvalConfig: hrApproval, estimatedPages: 2, industryRelevance: ['live_events', 'film'],
  },
  {
    id: 'day-rate-agreement', catalogNumber: 56, slug: 'people/day-rate-agreement',
    name: 'Day Rate Agreement', description: 'Day rate contractor agreement for short-term engagements.',
    department: 'people', team: 'Crew Mgmt', category: 'agreement',
    tags: ['day-rate', 'contractor', 'short-term'], icon: 'Clock',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['crew_rate_card'],
    contentSchema: {
      sections: [s('header', 'Agreement Header'), s('parties', 'Parties'), s('engagement', 'Engagement'), s('rate', 'Rate & Payment'), s('cancellation', 'Cancellation Policy'), s('signatures', 'Signatures')],
      variables: [v('contractor_name', 'Contractor'), v('event_name', 'Event/Project'), v('work_date', 'Work Date', 'date'), v('day_rate', 'Day Rate', 'currency'), v('call_time', 'Call Time')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['live_events', 'film'],
  },
  {
    id: 'freelancer-service-agreement', catalogNumber: 57, slug: 'people/freelancer-agreement',
    name: 'Freelancer Service Agreement', description: 'Service agreement for freelance professionals.',
    department: 'people', team: 'HR Admin', category: 'agreement',
    tags: ['freelancer', 'service', 'agreement'], icon: 'Briefcase',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['employee_profile'],
    contentSchema: {
      sections: [s('header', 'Agreement Header'), s('parties', 'Parties'), s('services', 'Services'), s('deliverables', 'Deliverables'), s('compensation', 'Compensation'), s('ip', 'Intellectual Property'), s('term', 'Term & Termination'), s('signatures', 'Signatures')],
      variables: [v('freelancer_name', 'Freelancer'), v('project_name', 'Project'), v('start_date', 'Start Date', 'date'), v('end_date', 'End Date', 'date'), v('fee', 'Total Fee', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: hrApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
  {
    id: 'employee-handbook-acknowledgment', catalogNumber: 58, slug: 'people/handbook-acknowledgment',
    name: 'Employee Handbook Acknowledgment', description: 'Acknowledgment form for employee handbook receipt.',
    department: 'people', team: 'Compliance', category: 'form',
    tags: ['handbook', 'acknowledgment', 'compliance'], icon: 'BookOpen',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['employee_profile'],
    contentSchema: {
      sections: [s('header', 'Form Header'), s('acknowledgment', 'Acknowledgment Statement'), s('key_policies', 'Key Policies Referenced'), s('signature', 'Employee Signature')],
      variables: [v('employee_name', 'Employee'), v('date', 'Date', 'date'), v('handbook_version', 'Handbook Version')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
];
