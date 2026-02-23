import type { DocumentTemplateDefinition } from '../template-registry';

const defaultLayout = {
  pageSize: 'letter' as const, orientation: 'portrait' as const,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  header: true, footer: true, pageNumbers: true,
};
const noApproval = { required: false, approverRoles: [], requiredApprovals: 0 };

function s(key: string, label: string, required = true, lockable = true) {
  return { key, label, required, lockable, contentType: 'richtext' as const, defaultContent: `<p>[${label} content]</p>` };
}
function v(key: string, label: string, type: 'text' | 'date' | 'number' | 'currency' | 'entity_ref' = 'text', required = true) {
  return { key, label, type, required, lockable: false };
}

export const networkTemplates: DocumentTemplateDefinition[] = [
  {
    id: 'membership-agreement', catalogNumber: 117, slug: 'network/membership-agreement',
    name: 'Membership Agreement', description: 'Community or organization membership agreement.',
    department: 'network', team: 'Community', category: 'agreement',
    tags: ['membership', 'community', 'agreement'], icon: 'Users',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Agreement Header'), s('parties', 'Parties'), s('membership_terms', 'Membership Terms'), s('benefits', 'Member Benefits'), s('fees', 'Fees & Payment'), s('code_of_conduct', 'Code of Conduct'), s('termination', 'Termination'), s('signatures', 'Signatures')],
      variables: [v('member_name', 'Member Name'), v('membership_type', 'Membership Type'), v('start_date', 'Start Date', 'date'), v('annual_fee', 'Annual Fee', 'currency', false)],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
  {
    id: 'event-invitation', catalogNumber: 118, slug: 'network/event-invitation',
    name: 'Event Invitation', description: 'Formal event invitation with RSVP details.',
    department: 'network', team: 'Events', category: 'letter',
    tags: ['invitation', 'event', 'rsvp'], icon: 'PartyPopper',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: ['event'],
    contentSchema: {
      sections: [s('header', 'Invitation Header'), s('body', 'Invitation Body'), s('event_details', 'Event Details'), s('rsvp', 'RSVP Information'), s('logistics', 'Logistics', false)],
      variables: [v('event_name', 'Event Name'), v('event_date', 'Event Date', 'date'), v('event_time', 'Event Time'), v('venue_name', 'Venue'), v('venue_address', 'Address'), v('rsvp_deadline', 'RSVP Deadline', 'date'), v('rsvp_contact', 'RSVP Contact')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'newsletter-doc', catalogNumber: 119, slug: 'network/newsletter',
    name: 'Newsletter', description: 'Periodic newsletter for community or client communication.',
    department: 'network', team: 'Marketing', category: 'letter',
    tags: ['newsletter', 'communication', 'marketing'], icon: 'Newspaper',
    outputFormats: ['pdf', 'email', 'html'], readinessStatus: 'ready', entityBindings: ['campaign'],
    contentSchema: {
      sections: [s('header', 'Newsletter Header'), s('featured', 'Featured Story'), s('news', 'News & Updates'), s('upcoming', 'Upcoming Events'), s('spotlight', 'Member Spotlight', false), s('footer', 'Footer')],
      variables: [v('newsletter_title', 'Newsletter Title'), v('issue_number', 'Issue #'), v('issue_date', 'Issue Date', 'date')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 4, industryRelevance: ['all'],
  },
  {
    id: 'community-guidelines', catalogNumber: 120, slug: 'network/community-guidelines',
    name: 'Community Guidelines', description: 'Community behavior and participation guidelines.',
    department: 'network', team: 'Moderation', category: 'policy',
    tags: ['community', 'guidelines', 'rules', 'moderation'], icon: 'BookOpen',
    outputFormats: ['pdf', 'html'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Guidelines Header'), s('welcome', 'Welcome'), s('values', 'Our Values'), s('expected_behavior', 'Expected Behavior'), s('prohibited_behavior', 'Prohibited Behavior'), s('enforcement', 'Enforcement'), s('reporting', 'Reporting'), s('contact', 'Contact')],
      variables: [v('community_name', 'Community Name'), v('effective_date', 'Effective Date', 'date'), v('moderator_contact', 'Moderator Contact')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
];
