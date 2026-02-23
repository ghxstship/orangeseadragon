import type { DocumentTemplateDefinition } from '../template-registry';

const defaultLayout = {
  pageSize: 'letter' as const, orientation: 'portrait' as const,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  header: true, footer: true, pageNumbers: true,
};
const noApproval = { required: false, approverRoles: [], requiredApprovals: 0 };
const salesApproval = { required: true, approverRoles: ['sales_manager', 'admin'], requiredApprovals: 1 };

function s(key: string, label: string, required = true, lockable = true) {
  return { key, label, required, lockable, contentType: 'richtext' as const, defaultContent: `<p>[${label} content]</p>` };
}
function v(key: string, label: string, type: 'text' | 'date' | 'number' | 'currency' | 'entity_ref' = 'text', required = true) {
  return { key, label, type, required, lockable: false };
}

export const businessTemplates: DocumentTemplateDefinition[] = [
  {
    id: 'business-proposal', catalogNumber: 59, slug: 'business/proposal',
    name: 'Business Proposal', description: 'Comprehensive business proposal with scope, pricing, and timeline.',
    department: 'business', team: 'Sales', category: 'proposal',
    tags: ['proposal', 'sales', 'business'], icon: 'FileSignature',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['deal', 'company'],
    contentSchema: {
      sections: [s('cover', 'Cover Page'), s('executive_summary', 'Executive Summary'), s('about_us', 'About Us'), s('understanding', 'Understanding Your Needs'), s('solution', 'Proposed Solution'), s('scope', 'Scope of Work'), s('timeline', 'Timeline'), s('pricing', 'Pricing'), s('terms', 'Terms & Conditions'), s('next_steps', 'Next Steps')],
      variables: [v('client_name', 'Client Name'), v('project_name', 'Project Name'), v('proposal_date', 'Proposal Date', 'date'), v('valid_until', 'Valid Until', 'date'), v('total_value', 'Total Value', 'currency'), v('prepared_by', 'Prepared By')],
      layout: defaultLayout,
    },
    approvalConfig: salesApproval, estimatedPages: 8, industryRelevance: ['all'],
  },
  {
    id: 'statement-of-work', catalogNumber: 60, slug: 'business/sow',
    name: 'Statement of Work (SOW)', description: 'Detailed scope, deliverables, and acceptance criteria.',
    department: 'business', team: 'Project Sales', category: 'contract',
    tags: ['sow', 'scope', 'deliverables'], icon: 'FileCheck',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['deal', 'project'],
    contentSchema: {
      sections: [s('header', 'SOW Header'), s('background', 'Background'), s('scope', 'Scope of Work'), s('deliverables', 'Deliverables'), s('timeline', 'Timeline & Milestones'), s('acceptance', 'Acceptance Criteria'), s('assumptions', 'Assumptions & Dependencies'), s('change_management', 'Change Management'), s('pricing', 'Pricing'), s('signatures', 'Signatures')],
      variables: [v('project_name', 'Project Name'), v('client_name', 'Client'), v('start_date', 'Start Date', 'date'), v('end_date', 'End Date', 'date'), v('total_value', 'Total Value', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: salesApproval, estimatedPages: 6, industryRelevance: ['all'],
  },
  {
    id: 'master-service-agreement', catalogNumber: 61, slug: 'business/msa',
    name: 'Master Service Agreement (MSA)', description: 'Umbrella agreement governing ongoing client relationship.',
    department: 'business', team: 'Legal', category: 'contract',
    tags: ['msa', 'master', 'agreement', 'legal'], icon: 'Scale',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['company'],
    contentSchema: {
      sections: [s('header', 'MSA Header'), s('parties', 'Parties'), s('services', 'Services'), s('payment', 'Payment Terms'), s('ip', 'Intellectual Property'), s('confidentiality', 'Confidentiality'), s('liability', 'Limitation of Liability'), s('indemnification', 'Indemnification'), s('term', 'Term & Termination'), s('general', 'General Provisions'), s('signatures', 'Signatures')],
      variables: [v('client_name', 'Client'), v('effective_date', 'Effective Date', 'date'), v('governing_law', 'Governing Law'), v('notice_period', 'Notice Period')],
      layout: defaultLayout,
    },
    approvalConfig: { required: true, approverRoles: ['legal', 'admin'], requiredApprovals: 1 },
    estimatedPages: 8, industryRelevance: ['all'],
  },
  {
    id: 'scope-change-order', catalogNumber: 62, slug: 'business/change-order',
    name: 'Scope Change Order', description: 'Formal request to modify project scope, timeline, or budget.',
    department: 'business', team: 'Project Sales', category: 'form',
    tags: ['change-order', 'scope', 'modification'], icon: 'RefreshCw',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['project'],
    contentSchema: {
      sections: [s('header', 'Change Order Header'), s('description', 'Change Description'), s('impact', 'Impact Assessment'), s('cost_impact', 'Cost Impact'), s('schedule_impact', 'Schedule Impact'), s('approval', 'Approval Signatures')],
      variables: [v('project_name', 'Project'), v('change_number', 'Change Order #'), v('requested_by', 'Requested By'), v('request_date', 'Request Date', 'date'), v('cost_change', 'Cost Change', 'currency'), v('schedule_change', 'Schedule Change (days)', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: salesApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'client-welcome-packet', catalogNumber: 63, slug: 'business/welcome-packet',
    name: 'Client Welcome Packet', description: 'Welcome package for new clients with key information and contacts.',
    department: 'business', team: 'Client Success', category: 'guide',
    tags: ['welcome', 'onboarding', 'client'], icon: 'Gift',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: ['company'],
    contentSchema: {
      sections: [s('welcome', 'Welcome Message'), s('team', 'Your Team'), s('process', 'How We Work'), s('communication', 'Communication Channels'), s('next_steps', 'Next Steps'), s('faq', 'FAQ')],
      variables: [v('client_name', 'Client Name'), v('account_manager', 'Account Manager'), v('am_email', 'AM Email'), v('am_phone', 'AM Phone')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 4, industryRelevance: ['all'],
  },
  {
    id: 'case-study', catalogNumber: 64, slug: 'business/case-study',
    name: 'Case Study', description: 'Client success story with challenge, solution, and results.',
    department: 'business', team: 'Marketing', category: 'brief',
    tags: ['case-study', 'success-story', 'marketing'], icon: 'Trophy',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['project', 'company'],
    contentSchema: {
      sections: [s('header', 'Case Study Header'), s('overview', 'Client Overview'), s('challenge', 'The Challenge'), s('solution', 'Our Solution'), s('results', 'Results & Metrics'), s('testimonial', 'Client Testimonial', false)],
      variables: [v('client_name', 'Client'), v('project_name', 'Project'), v('industry', 'Industry'), v('key_metric', 'Key Result Metric')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'sponsorship-proposal', catalogNumber: 65, slug: 'business/sponsorship-proposal',
    name: 'Sponsorship Proposal', description: 'Event sponsorship opportunity proposal with tiers and benefits.',
    department: 'business', team: 'Partnerships', category: 'proposal',
    tags: ['sponsorship', 'partnership', 'event'], icon: 'Handshake',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['deal', 'event'],
    contentSchema: {
      sections: [s('cover', 'Cover Page'), s('event_overview', 'Event Overview'), s('audience', 'Audience & Demographics'), s('sponsorship_tiers', 'Sponsorship Tiers'), s('benefits', 'Sponsor Benefits'), s('activation', 'Activation Opportunities'), s('investment', 'Investment Summary'), s('next_steps', 'Next Steps')],
      variables: [v('event_name', 'Event'), v('event_date', 'Event Date', 'date'), v('expected_attendance', 'Expected Attendance', 'number'), v('sponsor_name', 'Sponsor', 'text', false)],
      layout: defaultLayout,
    },
    approvalConfig: salesApproval, estimatedPages: 6, industryRelevance: ['live_events'],
  },
  {
    id: 'partnership-agreement', catalogNumber: 66, slug: 'business/partnership-agreement',
    name: 'Partnership Agreement', description: 'Formal partnership or collaboration agreement.',
    department: 'business', team: 'Partnerships', category: 'agreement',
    tags: ['partnership', 'collaboration', 'agreement'], icon: 'Users',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['partner'],
    contentSchema: {
      sections: [s('header', 'Agreement Header'), s('parties', 'Parties'), s('purpose', 'Purpose'), s('responsibilities', 'Responsibilities'), s('financial', 'Financial Arrangements'), s('ip', 'Intellectual Property'), s('term', 'Term & Termination'), s('signatures', 'Signatures')],
      variables: [v('partner_name', 'Partner'), v('effective_date', 'Effective Date', 'date'), v('term', 'Term')],
      layout: defaultLayout,
    },
    approvalConfig: salesApproval, estimatedPages: 4, industryRelevance: ['all'],
  },
  {
    id: 'rfp-response-doc', catalogNumber: 67, slug: 'business/rfp-response',
    name: 'RFP Response', description: 'Structured response to a Request for Proposal.',
    department: 'business', team: 'Sales', category: 'proposal',
    tags: ['rfp', 'response', 'bid'], icon: 'FileSearch',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['rfp_response'],
    contentSchema: {
      sections: [s('cover', 'Cover Letter'), s('executive_summary', 'Executive Summary'), s('company_overview', 'Company Overview'), s('approach', 'Technical Approach'), s('team', 'Proposed Team'), s('timeline', 'Timeline'), s('pricing', 'Pricing'), s('references', 'References'), s('appendix', 'Appendix', false)],
      variables: [v('rfp_title', 'RFP Title'), v('issuer', 'Issuing Organization'), v('submission_date', 'Submission Date', 'date'), v('total_value', 'Proposed Value', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: salesApproval, estimatedPages: 10, industryRelevance: ['all'],
  },
  {
    id: 'meeting-minutes', catalogNumber: 68, slug: 'business/meeting-minutes',
    name: 'Meeting Minutes', description: 'Structured meeting notes with decisions and action items.',
    department: 'business', team: 'General', category: 'memo',
    tags: ['meeting', 'minutes', 'notes', 'actions'], icon: 'NotebookPen',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Meeting Header'), s('attendees', 'Attendees'), s('agenda', 'Agenda'), s('discussion', 'Discussion'), s('decisions', 'Decisions'), s('action_items', 'Action Items'), s('next_meeting', 'Next Meeting')],
      variables: [v('meeting_title', 'Meeting Title'), v('meeting_date', 'Date', 'date'), v('location', 'Location'), v('facilitator', 'Facilitator'), v('note_taker', 'Note Taker')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'follow-up-letter', catalogNumber: 69, slug: 'business/follow-up-letter',
    name: 'Follow-Up Letter', description: 'Post-meeting or post-event follow-up correspondence.',
    department: 'business', team: 'Sales', category: 'letter',
    tags: ['follow-up', 'correspondence', 'sales'], icon: 'Reply',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: ['deal', 'contact'],
    contentSchema: {
      sections: [s('header', 'Letter Header'), s('greeting', 'Greeting'), s('body', 'Letter Body'), s('next_steps', 'Next Steps'), s('closing', 'Closing')],
      variables: [v('recipient_name', 'Recipient'), v('date', 'Date', 'date'), v('reference', 'Reference (meeting/event)')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'thank-you-letter', catalogNumber: 70, slug: 'business/thank-you-letter',
    name: 'Thank You Letter', description: 'Client appreciation and thank you correspondence.',
    department: 'business', team: 'Client Success', category: 'letter',
    tags: ['thank-you', 'appreciation', 'client'], icon: 'Heart',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: ['company', 'contact'],
    contentSchema: {
      sections: [s('header', 'Letter Header'), s('greeting', 'Greeting'), s('body', 'Thank You Message'), s('closing', 'Closing')],
      variables: [v('recipient_name', 'Recipient'), v('date', 'Date', 'date'), v('occasion', 'Occasion')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'renewal-notice', catalogNumber: 71, slug: 'business/renewal-notice',
    name: 'Renewal Notice', description: 'Contract or subscription renewal notification.',
    department: 'business', team: 'Account Mgmt', category: 'notice',
    tags: ['renewal', 'contract', 'notification'], icon: 'RotateCw',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: ['contract'],
    contentSchema: {
      sections: [s('header', 'Notice Header'), s('current_terms', 'Current Agreement Summary'), s('renewal_terms', 'Renewal Terms'), s('pricing', 'Renewal Pricing'), s('action_required', 'Action Required'), s('contact', 'Contact Information')],
      variables: [v('client_name', 'Client'), v('contract_number', 'Contract #'), v('expiry_date', 'Current Expiry', 'date'), v('renewal_date', 'Renewal Date', 'date'), v('renewal_value', 'Renewal Value', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'price-list-rate-card', catalogNumber: 72, slug: 'business/rate-card',
    name: 'Price List / Rate Card', description: 'Published pricing schedule for services or products.',
    department: 'business', team: 'Sales', category: 'schedule',
    tags: ['price-list', 'rate-card', 'pricing'], icon: 'DollarSign',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Rate Card Header'), s('services', 'Services & Pricing'), s('packages', 'Packages', false), s('terms', 'Terms & Conditions'), s('validity', 'Validity Period')],
      variables: [v('effective_date', 'Effective Date', 'date'), v('valid_until', 'Valid Until', 'date'), v('currency', 'Currency')],
      layout: defaultLayout,
    },
    approvalConfig: salesApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
];
