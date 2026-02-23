import type { DocumentTemplateDefinition } from '../template-registry';

const defaultLayout = {
  pageSize: 'letter' as const, orientation: 'portrait' as const,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  header: true, footer: true, pageNumbers: true,
};
const noApproval = { required: false, approverRoles: [], requiredApprovals: 0 };
const procApproval = { required: true, approverRoles: ['procurement_manager', 'admin'], requiredApprovals: 1 };

function s(key: string, label: string, required = true, lockable = true) {
  return { key, label, required, lockable, contentType: 'richtext' as const, defaultContent: `<p>[${label} content]</p>` };
}
function v(key: string, label: string, type: 'text' | 'date' | 'number' | 'currency' | 'entity_ref' = 'text', required = true) {
  return { key, label, type, required, lockable: false };
}

export const procurementTemplates: DocumentTemplateDefinition[] = [
  {
    id: 'request-for-proposal', catalogNumber: 121, slug: 'procurement/rfp',
    name: 'Request for Proposal (RFP)', description: 'Formal request for vendor proposals.',
    department: 'procurement', team: 'Sourcing', category: 'form',
    tags: ['rfp', 'proposal', 'sourcing', 'vendor'], icon: 'FileSearch',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'RFP Header'), s('introduction', 'Introduction'), s('background', 'Background'), s('scope', 'Scope of Work'), s('requirements', 'Requirements'), s('evaluation', 'Evaluation Criteria'), s('submission', 'Submission Instructions'), s('timeline', 'Timeline'), s('terms', 'Terms & Conditions')],
      variables: [v('rfp_number', 'RFP Number'), v('title', 'RFP Title'), v('issue_date', 'Issue Date', 'date'), v('due_date', 'Submission Deadline', 'date'), v('contact_name', 'Contact Person'), v('contact_email', 'Contact Email')],
      layout: defaultLayout,
    },
    approvalConfig: procApproval, estimatedPages: 6, industryRelevance: ['all'],
  },
  {
    id: 'request-for-quotation', catalogNumber: 122, slug: 'procurement/rfq',
    name: 'Request for Quotation (RFQ)', description: 'Request for pricing quotes from vendors.',
    department: 'procurement', team: 'Sourcing', category: 'form',
    tags: ['rfq', 'quotation', 'pricing', 'vendor'], icon: 'FileQuestion',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'RFQ Header'), s('items', 'Items / Services Required'), s('specifications', 'Specifications'), s('delivery', 'Delivery Requirements'), s('submission', 'Submission Instructions'), s('terms', 'Terms')],
      variables: [v('rfq_number', 'RFQ Number'), v('issue_date', 'Issue Date', 'date'), v('due_date', 'Quote Deadline', 'date'), v('contact_name', 'Contact'), v('delivery_date', 'Required Delivery Date', 'date')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'vendor-evaluation-scorecard', catalogNumber: 123, slug: 'procurement/vendor-scorecard',
    name: 'Vendor Evaluation Scorecard', description: 'Structured vendor assessment and scoring form.',
    department: 'procurement', team: 'Vendor Mgmt', category: 'assessment',
    tags: ['vendor', 'evaluation', 'scorecard', 'assessment'], icon: 'Star',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Scorecard Header'), s('vendor_info', 'Vendor Information'), s('criteria', 'Evaluation Criteria'), s('scoring', 'Scoring Matrix'), s('comments', 'Comments & Recommendations'), s('summary', 'Overall Score')],
      variables: [v('vendor_name', 'Vendor'), v('evaluation_date', 'Evaluation Date', 'date'), v('evaluator', 'Evaluator'), v('category', 'Vendor Category'), v('overall_score', 'Overall Score', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'vendor-onboarding-checklist', catalogNumber: 124, slug: 'procurement/vendor-onboarding',
    name: 'Vendor Onboarding Checklist', description: 'New vendor setup and verification checklist.',
    department: 'procurement', team: 'Vendor Mgmt', category: 'checklist',
    tags: ['vendor', 'onboarding', 'checklist', 'setup'], icon: 'ClipboardList',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Checklist Header'), s('company_info', 'Company Information'), s('documentation', 'Required Documentation'), s('compliance', 'Compliance Verification'), s('banking', 'Banking & Payment Setup'), s('contacts', 'Key Contacts'), s('approval', 'Approval')],
      variables: [v('vendor_name', 'Vendor'), v('onboarding_date', 'Onboarding Date', 'date'), v('category', 'Vendor Category'), v('assigned_to', 'Assigned To')],
      layout: defaultLayout,
    },
    approvalConfig: procApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'purchase-requisition', catalogNumber: 125, slug: 'procurement/purchase-requisition',
    name: 'Purchase Requisition', description: 'Internal request to purchase goods or services.',
    department: 'procurement', team: 'Purchasing', category: 'form',
    tags: ['requisition', 'purchase', 'request'], icon: 'ShoppingBag',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Requisition Header'), s('items', 'Requested Items'), s('justification', 'Business Justification'), s('budget', 'Budget Information'), s('approval', 'Approval Chain')],
      variables: [v('requisition_number', 'Requisition #'), v('requested_by', 'Requested By'), v('department', 'Department'), v('request_date', 'Date', 'date'), v('estimated_total', 'Estimated Total', 'currency'), v('needed_by', 'Needed By', 'date')],
      layout: defaultLayout,
    },
    approvalConfig: procApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'supplier-quality-agreement', catalogNumber: 126, slug: 'procurement/quality-agreement',
    name: 'Supplier Quality Agreement', description: 'Quality standards and expectations agreement with suppliers.',
    department: 'procurement', team: 'Quality', category: 'agreement',
    tags: ['quality', 'supplier', 'agreement', 'standards'], icon: 'BadgeCheck',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Agreement Header'), s('parties', 'Parties'), s('quality_standards', 'Quality Standards'), s('inspection', 'Inspection & Testing'), s('non_conformance', 'Non-Conformance Handling'), s('continuous_improvement', 'Continuous Improvement'), s('audit_rights', 'Audit Rights'), s('signatures', 'Signatures')],
      variables: [v('supplier_name', 'Supplier'), v('effective_date', 'Effective Date', 'date'), v('product_category', 'Product/Service Category')],
      layout: defaultLayout,
    },
    approvalConfig: procApproval, estimatedPages: 4, industryRelevance: ['all'],
  },
];
