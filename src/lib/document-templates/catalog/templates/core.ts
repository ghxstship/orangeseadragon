import type { DocumentTemplateDefinition } from '../template-registry';

const defaultLayout = {
  pageSize: 'letter' as const, orientation: 'portrait' as const,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  header: true, footer: true, pageNumbers: true,
};
const noApproval = { required: false, approverRoles: [], requiredApprovals: 0 };
const pmApproval = { required: true, approverRoles: ['project_manager', 'admin'], requiredApprovals: 1 };

function s(key: string, label: string, required = true, lockable = true) {
  return { key, label, required, lockable, contentType: 'richtext' as const, defaultContent: `<p>[${label} content]</p>` };
}
function v(key: string, label: string, type: 'text' | 'date' | 'number' | 'currency' | 'entity_ref' = 'text', required = true) {
  return { key, label, type, required, lockable: false };
}

export const coreTemplates: DocumentTemplateDefinition[] = [
  {
    id: 'general-letter', catalogNumber: 109, slug: 'core/general-letter',
    name: 'General Letter', description: 'Standard business letter template.',
    department: 'core', team: 'General', category: 'letter',
    tags: ['letter', 'correspondence', 'general'], icon: 'Mail',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Letter Header'), s('greeting', 'Greeting'), s('body', 'Letter Body'), s('closing', 'Closing'), s('signature', 'Signature Block')],
      variables: [v('recipient_name', 'Recipient'), v('recipient_title', 'Recipient Title', 'text', false), v('recipient_company', 'Recipient Company', 'text', false), v('date', 'Date', 'date'), v('subject', 'Subject'), v('sender_name', 'Sender'), v('sender_title', 'Sender Title')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'internal-memo', catalogNumber: 110, slug: 'core/internal-memo',
    name: 'Internal Memo', description: 'Internal memorandum for organizational communication.',
    department: 'core', team: 'General', category: 'memo',
    tags: ['memo', 'internal', 'communication'], icon: 'FileText',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Memo Header'), s('body', 'Memo Body'), s('action_items', 'Action Items', false)],
      variables: [v('to', 'To'), v('from', 'From'), v('date', 'Date', 'date'), v('subject', 'Subject'), v('cc', 'CC', 'text', false)],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'meeting-agenda', catalogNumber: 111, slug: 'core/meeting-agenda',
    name: 'Meeting Agenda', description: 'Structured meeting agenda with time allocations.',
    department: 'core', team: 'General', category: 'form',
    tags: ['meeting', 'agenda', 'schedule'], icon: 'ListOrdered',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Agenda Header'), s('objectives', 'Meeting Objectives'), s('agenda_items', 'Agenda Items'), s('logistics', 'Logistics', false)],
      variables: [v('meeting_title', 'Meeting Title'), v('date', 'Date', 'date'), v('time', 'Time'), v('location', 'Location'), v('facilitator', 'Facilitator'), v('duration', 'Duration')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'project-brief', catalogNumber: 112, slug: 'core/project-brief',
    name: 'Project Brief', description: 'High-level project overview with objectives and constraints.',
    department: 'core', team: 'Project Mgmt', category: 'brief',
    tags: ['project', 'brief', 'overview'], icon: 'FileText',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['project'],
    contentSchema: {
      sections: [s('header', 'Brief Header'), s('background', 'Background'), s('objectives', 'Objectives'), s('scope', 'Scope'), s('stakeholders', 'Key Stakeholders'), s('timeline', 'Timeline'), s('budget', 'Budget Overview'), s('risks', 'Key Risks'), s('success_criteria', 'Success Criteria')],
      variables: [v('project_name', 'Project Name'), v('project_manager', 'Project Manager'), v('start_date', 'Start Date', 'date'), v('end_date', 'Target End Date', 'date'), v('budget', 'Budget', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: pmApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
  {
    id: 'change-request-form', catalogNumber: 113, slug: 'core/change-request',
    name: 'Change Request Form', description: 'Formal change request for project scope, timeline, or resources.',
    department: 'core', team: 'Project Mgmt', category: 'form',
    tags: ['change-request', 'project', 'modification'], icon: 'RefreshCw',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['project'],
    contentSchema: {
      sections: [s('header', 'Request Header'), s('description', 'Change Description'), s('justification', 'Justification'), s('impact', 'Impact Analysis'), s('alternatives', 'Alternatives Considered', false), s('approval', 'Approval')],
      variables: [v('project_name', 'Project'), v('request_number', 'Request #'), v('requested_by', 'Requested By'), v('request_date', 'Date', 'date'), v('priority', 'Priority')],
      layout: defaultLayout,
    },
    approvalConfig: pmApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'approval-request-form', catalogNumber: 114, slug: 'core/approval-request',
    name: 'Approval Request Form', description: 'Generic approval request form for any business decision.',
    department: 'core', team: 'General', category: 'form',
    tags: ['approval', 'request', 'authorization'], icon: 'CheckCircle',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['approval'],
    contentSchema: {
      sections: [s('header', 'Request Header'), s('request_details', 'Request Details'), s('justification', 'Justification'), s('financial_impact', 'Financial Impact', false), s('approval', 'Approval Chain')],
      variables: [v('request_title', 'Request Title'), v('requested_by', 'Requested By'), v('request_date', 'Date', 'date'), v('department', 'Department'), v('amount', 'Amount (if applicable)', 'currency', false)],
      layout: defaultLayout,
    },
    approvalConfig: { required: true, approverRoles: ['manager', 'admin'], requiredApprovals: 1 },
    estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'handover-document', catalogNumber: 115, slug: 'core/handover-document',
    name: 'Handover Document', description: 'Project or role handover documentation.',
    department: 'core', team: 'Project Mgmt', category: 'guide',
    tags: ['handover', 'transition', 'documentation'], icon: 'ArrowRightLeft',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['project'],
    contentSchema: {
      sections: [s('header', 'Handover Header'), s('overview', 'Project/Role Overview'), s('current_status', 'Current Status'), s('key_contacts', 'Key Contacts'), s('pending_items', 'Pending Items'), s('risks', 'Known Risks & Issues'), s('documentation', 'Key Documentation'), s('access', 'Access & Credentials')],
      variables: [v('project_name', 'Project/Role'), v('from_person', 'Handing Over From'), v('to_person', 'Handing Over To'), v('handover_date', 'Handover Date', 'date')],
      layout: defaultLayout,
    },
    approvalConfig: pmApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
  {
    id: 'standard-operating-procedure', catalogNumber: 116, slug: 'core/sop',
    name: 'Standard Operating Procedure', description: 'Step-by-step procedure documentation.',
    department: 'core', team: 'Operations', category: 'manual',
    tags: ['sop', 'procedure', 'standard', 'operations'], icon: 'BookOpen',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'SOP Header'), s('purpose', 'Purpose'), s('scope', 'Scope'), s('definitions', 'Definitions', false), s('responsibilities', 'Responsibilities'), s('procedure', 'Procedure Steps'), s('references', 'References', false), s('revision_history', 'Revision History')],
      variables: [v('sop_number', 'SOP Number'), v('title', 'SOP Title'), v('department', 'Department'), v('effective_date', 'Effective Date', 'date'), v('author', 'Author'), v('version', 'Version')],
      layout: defaultLayout,
    },
    approvalConfig: { required: true, approverRoles: ['department_head', 'admin'], requiredApprovals: 1 },
    estimatedPages: 4, industryRelevance: ['all'],
  },
];
