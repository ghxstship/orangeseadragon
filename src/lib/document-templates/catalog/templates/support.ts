import type { DocumentTemplateDefinition } from '../template-registry';

const defaultLayout = {
  pageSize: 'letter' as const, orientation: 'portrait' as const,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  header: true, footer: true, pageNumbers: true,
};
const noApproval = { required: false, approverRoles: [], requiredApprovals: 0 };
const supportApproval = { required: true, approverRoles: ['support_manager', 'admin'], requiredApprovals: 1 };

function s(key: string, label: string, required = true, lockable = true) {
  return { key, label, required, lockable, contentType: 'richtext' as const, defaultContent: `<p>[${label} content]</p>` };
}
function v(key: string, label: string, type: 'text' | 'date' | 'number' | 'currency' | 'entity_ref' = 'text', required = true) {
  return { key, label, type, required, lockable: false };
}

export const supportTemplates: DocumentTemplateDefinition[] = [
  {
    id: 'ticket-summary-report', catalogNumber: 131, slug: 'support/ticket-summary',
    name: 'Ticket Summary Report', description: 'Support ticket resolution summary for client records.',
    department: 'support', team: 'Support', category: 'report',
    tags: ['ticket', 'summary', 'resolution', 'support'], icon: 'Ticket',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: ['support_ticket'],
    contentSchema: {
      sections: [s('header', 'Report Header'), s('ticket_info', 'Ticket Information'), s('issue', 'Issue Description'), s('resolution', 'Resolution'), s('timeline', 'Resolution Timeline'), s('follow_up', 'Follow-Up Actions', false)],
      variables: [v('ticket_number', 'Ticket #'), v('client_name', 'Client'), v('reported_date', 'Reported Date', 'date'), v('resolved_date', 'Resolved Date', 'date'), v('assigned_to', 'Assigned To'), v('priority', 'Priority'), v('category', 'Category')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'service-level-agreement', catalogNumber: 132, slug: 'support/sla',
    name: 'Service Level Agreement (SLA)', description: 'Service level commitments and performance metrics.',
    department: 'support', team: 'Service Mgmt', category: 'agreement',
    tags: ['sla', 'service-level', 'agreement', 'performance'], icon: 'Gauge',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['company'],
    contentSchema: {
      sections: [s('header', 'SLA Header'), s('parties', 'Parties'), s('services', 'Service Description'), s('metrics', 'Service Level Metrics'), s('response_times', 'Response & Resolution Times'), s('escalation', 'Escalation Procedures'), s('reporting', 'Reporting & Review'), s('penalties', 'Service Credits / Penalties'), s('term', 'Term & Termination'), s('signatures', 'Signatures')],
      variables: [v('client_name', 'Client'), v('effective_date', 'Effective Date', 'date'), v('uptime_target', 'Uptime Target (%)'), v('response_time', 'Response Time Target'), v('resolution_time', 'Resolution Time Target')],
      layout: defaultLayout,
    },
    approvalConfig: supportApproval, estimatedPages: 5, industryRelevance: ['all'],
  },
  {
    id: 'escalation-report', catalogNumber: 133, slug: 'support/escalation-report',
    name: 'Escalation Report', description: 'Escalated issue documentation with impact and resolution plan.',
    department: 'support', team: 'Support', category: 'report',
    tags: ['escalation', 'report', 'issue', 'resolution'], icon: 'ArrowUpCircle',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['support_ticket'],
    contentSchema: {
      sections: [s('header', 'Escalation Header'), s('issue', 'Issue Summary'), s('impact', 'Business Impact'), s('timeline', 'Timeline of Events'), s('actions_taken', 'Actions Taken'), s('resolution_plan', 'Resolution Plan'), s('prevention', 'Prevention Measures')],
      variables: [v('ticket_number', 'Ticket #'), v('client_name', 'Client'), v('escalation_date', 'Escalation Date', 'date'), v('severity', 'Severity'), v('escalated_by', 'Escalated By'), v('escalated_to', 'Escalated To')],
      layout: defaultLayout,
    },
    approvalConfig: supportApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'customer-satisfaction-survey', catalogNumber: 134, slug: 'support/csat-survey',
    name: 'Customer Satisfaction Survey', description: 'Post-service customer satisfaction survey form.',
    department: 'support', team: 'Quality', category: 'form',
    tags: ['csat', 'survey', 'satisfaction', 'feedback'], icon: 'SmilePlus',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: ['support_ticket'],
    contentSchema: {
      sections: [s('header', 'Survey Header'), s('rating', 'Overall Rating'), s('service_quality', 'Service Quality'), s('response_time', 'Response Time'), s('resolution', 'Resolution Effectiveness'), s('comments', 'Additional Comments'), s('follow_up', 'Follow-Up Preference', false)],
      variables: [v('client_name', 'Client'), v('ticket_number', 'Related Ticket #', 'text', false), v('survey_date', 'Survey Date', 'date'), v('service_type', 'Service Type')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
];
