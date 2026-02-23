import type { DocumentTemplateDefinition } from '../template-registry';

const defaultLayout = {
  pageSize: 'letter' as const, orientation: 'portrait' as const,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  header: true, footer: true, pageNumbers: true,
};
const noApproval = { required: false, approverRoles: [], requiredApprovals: 0 };
const legalApproval = { required: true, approverRoles: ['legal', 'compliance_officer', 'admin'], requiredApprovals: 1 };

function s(key: string, label: string, required = true, lockable = true) {
  return { key, label, required, lockable, contentType: 'richtext' as const, defaultContent: `<p>[${label} content]</p>` };
}
function v(key: string, label: string, type: 'text' | 'date' | 'number' | 'currency' | 'entity_ref' = 'text', required = true) {
  return { key, label, type, required, lockable: false };
}

export const complianceTemplates: DocumentTemplateDefinition[] = [
  {
    id: 'certificate-of-insurance', catalogNumber: 97, slug: 'compliance/coi',
    name: 'Certificate of Insurance (COI)', description: 'Proof of insurance coverage certificate.',
    department: 'compliance', team: 'Risk Mgmt', category: 'certificate',
    tags: ['insurance', 'certificate', 'coi', 'coverage'], icon: 'ShieldCheck',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['certificate_of_insurance'],
    contentSchema: {
      sections: [s('header', 'Certificate Header'), s('insured', 'Insured Party'), s('coverage', 'Coverage Details'), s('policy_info', 'Policy Information'), s('additional_insured', 'Additional Insured', false), s('authorized', 'Authorized Representative')],
      variables: [v('insured_name', 'Insured Name'), v('policy_number', 'Policy Number'), v('effective_date', 'Effective Date', 'date'), v('expiry_date', 'Expiry Date', 'date'), v('coverage_amount', 'Coverage Amount', 'currency'), v('insurer', 'Insurance Company')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'insurance-claim-form', catalogNumber: 98, slug: 'compliance/insurance-claim',
    name: 'Insurance Claim Form', description: 'Insurance claim submission form.',
    department: 'compliance', team: 'Risk Mgmt', category: 'form',
    tags: ['insurance', 'claim', 'form'], icon: 'FileWarning',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['insurance'],
    contentSchema: {
      sections: [s('header', 'Claim Header'), s('policy_info', 'Policy Information'), s('incident', 'Incident Details'), s('damages', 'Damages / Loss'), s('supporting_docs', 'Supporting Documentation'), s('declaration', 'Declaration')],
      variables: [v('policy_number', 'Policy #'), v('claim_date', 'Claim Date', 'date'), v('incident_date', 'Incident Date', 'date'), v('claimant', 'Claimant'), v('estimated_loss', 'Estimated Loss', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: legalApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'compliance-audit-report', catalogNumber: 99, slug: 'compliance/audit-report',
    name: 'Compliance Audit Report', description: 'Internal compliance audit findings and recommendations.',
    department: 'compliance', team: 'Compliance', category: 'report',
    tags: ['compliance', 'audit', 'findings'], icon: 'ClipboardCheck',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Audit Header'), s('scope', 'Audit Scope'), s('methodology', 'Methodology'), s('findings', 'Findings'), s('risk_assessment', 'Risk Assessment'), s('recommendations', 'Recommendations'), s('action_plan', 'Action Plan')],
      variables: [v('audit_title', 'Audit Title'), v('audit_date', 'Audit Date', 'date'), v('auditor', 'Lead Auditor'), v('department', 'Department Audited'), v('overall_rating', 'Overall Rating')],
      layout: defaultLayout,
    },
    approvalConfig: legalApproval, estimatedPages: 5, industryRelevance: ['all'],
  },
  {
    id: 'data-processing-agreement', catalogNumber: 100, slug: 'compliance/dpa',
    name: 'Data Processing Agreement (DPA)', description: 'GDPR-compliant data processing agreement.',
    department: 'compliance', team: 'Privacy', category: 'agreement',
    tags: ['dpa', 'gdpr', 'data-processing', 'privacy'], icon: 'Database',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['company'],
    contentSchema: {
      sections: [s('header', 'DPA Header'), s('parties', 'Parties'), s('definitions', 'Definitions'), s('scope', 'Scope of Processing'), s('obligations', 'Processor Obligations'), s('security', 'Security Measures'), s('sub_processors', 'Sub-Processors'), s('data_subject_rights', 'Data Subject Rights'), s('breach_notification', 'Breach Notification'), s('term', 'Term & Termination'), s('signatures', 'Signatures')],
      variables: [v('controller_name', 'Data Controller'), v('processor_name', 'Data Processor'), v('effective_date', 'Effective Date', 'date'), v('data_types', 'Types of Personal Data'), v('processing_purpose', 'Processing Purpose')],
      layout: defaultLayout,
    },
    approvalConfig: legalApproval, estimatedPages: 8, industryRelevance: ['all'], complianceRelevance: ['gdpr', 'ccpa'],
  },
  {
    id: 'privacy-notice', catalogNumber: 101, slug: 'compliance/privacy-notice',
    name: 'Privacy Notice', description: 'Public-facing privacy notice for data collection.',
    department: 'compliance', team: 'Privacy', category: 'notice',
    tags: ['privacy', 'notice', 'gdpr', 'data'], icon: 'Eye',
    outputFormats: ['pdf', 'html'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Notice Header'), s('data_collected', 'Data We Collect'), s('purpose', 'How We Use Your Data'), s('legal_basis', 'Legal Basis'), s('sharing', 'Data Sharing'), s('retention', 'Data Retention'), s('rights', 'Your Rights'), s('contact', 'Contact Information')],
      variables: [v('company_name', 'Company Name'), v('effective_date', 'Effective Date', 'date'), v('dpo_email', 'DPO Email'), v('jurisdiction', 'Jurisdiction')],
      layout: defaultLayout,
    },
    approvalConfig: legalApproval, estimatedPages: 4, industryRelevance: ['all'], complianceRelevance: ['gdpr', 'ccpa', 'lgpd'],
  },
  {
    id: 'terms-of-service', catalogNumber: 102, slug: 'compliance/terms-of-service',
    name: 'Terms of Service', description: 'Terms and conditions for service usage.',
    department: 'compliance', team: 'Legal', category: 'policy',
    tags: ['terms', 'service', 'legal', 'conditions'], icon: 'ScrollText',
    outputFormats: ['pdf', 'html'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Terms Header'), s('acceptance', 'Acceptance of Terms'), s('services', 'Description of Services'), s('user_obligations', 'User Obligations'), s('payment', 'Payment Terms'), s('ip', 'Intellectual Property'), s('liability', 'Limitation of Liability'), s('termination', 'Termination'), s('governing_law', 'Governing Law'), s('changes', 'Changes to Terms')],
      variables: [v('company_name', 'Company'), v('effective_date', 'Effective Date', 'date'), v('governing_law', 'Governing Law/Jurisdiction')],
      layout: defaultLayout,
    },
    approvalConfig: legalApproval, estimatedPages: 6, industryRelevance: ['all'],
  },
  {
    id: 'acceptable-use-policy', catalogNumber: 103, slug: 'compliance/acceptable-use',
    name: 'Acceptable Use Policy', description: 'IT systems and network acceptable use policy.',
    department: 'compliance', team: 'IT/Security', category: 'policy',
    tags: ['acceptable-use', 'it', 'security', 'policy'], icon: 'Monitor',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Policy Header'), s('purpose', 'Purpose'), s('scope', 'Scope'), s('acceptable_use', 'Acceptable Use'), s('prohibited_use', 'Prohibited Use'), s('monitoring', 'Monitoring & Enforcement'), s('consequences', 'Consequences'), s('acknowledgment', 'Acknowledgment')],
      variables: [v('company_name', 'Company'), v('effective_date', 'Effective Date', 'date'), v('it_contact', 'IT Contact')],
      layout: defaultLayout,
    },
    approvalConfig: legalApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
  {
    id: 'workplace-safety-policy', catalogNumber: 104, slug: 'compliance/workplace-safety',
    name: 'Workplace Safety Policy', description: 'Occupational health and safety policy.',
    department: 'compliance', team: 'Safety', category: 'policy',
    tags: ['safety', 'workplace', 'ohs', 'policy'], icon: 'HardHat',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Policy Header'), s('commitment', 'Safety Commitment'), s('responsibilities', 'Responsibilities'), s('hazard_reporting', 'Hazard Reporting'), s('emergency_procedures', 'Emergency Procedures'), s('training', 'Training Requirements'), s('incident_reporting', 'Incident Reporting'), s('review', 'Policy Review')],
      variables: [v('company_name', 'Company'), v('effective_date', 'Effective Date', 'date'), v('safety_officer', 'Safety Officer')],
      layout: defaultLayout,
    },
    approvalConfig: legalApproval, estimatedPages: 4, industryRelevance: ['all'], complianceRelevance: ['osha'],
  },
  {
    id: 'anti-harassment-policy', catalogNumber: 105, slug: 'compliance/anti-harassment',
    name: 'Anti-Harassment Policy', description: 'Workplace anti-harassment and anti-discrimination policy.',
    department: 'compliance', team: 'HR/Legal', category: 'policy',
    tags: ['harassment', 'discrimination', 'policy', 'workplace'], icon: 'ShieldAlert',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Policy Header'), s('statement', 'Policy Statement'), s('definitions', 'Definitions'), s('scope', 'Scope'), s('reporting', 'Reporting Procedures'), s('investigation', 'Investigation Process'), s('consequences', 'Consequences'), s('retaliation', 'Anti-Retaliation'), s('resources', 'Resources')],
      variables: [v('company_name', 'Company'), v('effective_date', 'Effective Date', 'date'), v('hr_contact', 'HR Contact'), v('hotline', 'Reporting Hotline', 'text', false)],
      layout: defaultLayout,
    },
    approvalConfig: legalApproval, estimatedPages: 4, industryRelevance: ['all'],
  },
  {
    id: 'permit-application', catalogNumber: 106, slug: 'compliance/permit-application',
    name: 'Permit Application', description: 'Event or construction permit application form.',
    department: 'compliance', team: 'Permitting', category: 'permit',
    tags: ['permit', 'application', 'license'], icon: 'FileCheck2',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['permit'],
    contentSchema: {
      sections: [s('header', 'Application Header'), s('applicant', 'Applicant Information'), s('event_details', 'Event / Activity Details'), s('site_plan', 'Site Plan'), s('safety_plan', 'Safety Plan Summary'), s('insurance', 'Insurance Documentation'), s('signatures', 'Signatures')],
      variables: [v('applicant_name', 'Applicant'), v('event_name', 'Event/Activity'), v('event_date', 'Date', 'date'), v('venue_address', 'Location/Address'), v('expected_attendance', 'Expected Attendance', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 3, industryRelevance: ['live_events'],
  },
  {
    id: 'noise-variance-application', catalogNumber: 107, slug: 'compliance/noise-variance',
    name: 'Noise Variance Application', description: 'Application for noise level variance or exemption.',
    department: 'compliance', team: 'Permitting', category: 'permit',
    tags: ['noise', 'variance', 'permit', 'exemption'], icon: 'Volume2',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['permit', 'venue'],
    contentSchema: {
      sections: [s('header', 'Application Header'), s('applicant', 'Applicant'), s('event_details', 'Event Details'), s('noise_levels', 'Proposed Noise Levels'), s('mitigation', 'Mitigation Measures'), s('community', 'Community Notification Plan')],
      variables: [v('applicant_name', 'Applicant'), v('event_name', 'Event'), v('event_date', 'Date', 'date'), v('venue_address', 'Address'), v('max_db', 'Maximum dB Level', 'number'), v('end_time', 'Music End Time')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['live_events'],
  },
  {
    id: 'fire-safety-certificate', catalogNumber: 108, slug: 'compliance/fire-safety',
    name: 'Fire Safety Certificate', description: 'Fire safety compliance certificate for venues.',
    department: 'compliance', team: 'Safety', category: 'certificate',
    tags: ['fire', 'safety', 'certificate', 'venue'], icon: 'Flame',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['venue'],
    contentSchema: {
      sections: [s('header', 'Certificate Header'), s('venue_info', 'Venue Information'), s('inspection', 'Inspection Details'), s('compliance', 'Compliance Items'), s('conditions', 'Conditions'), s('authorized', 'Authorized Signature')],
      variables: [v('venue_name', 'Venue'), v('venue_address', 'Address'), v('inspection_date', 'Inspection Date', 'date'), v('max_occupancy', 'Maximum Occupancy', 'number'), v('inspector', 'Fire Inspector')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['live_events'],
  },
];
