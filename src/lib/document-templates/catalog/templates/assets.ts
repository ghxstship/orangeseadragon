import type { DocumentTemplateDefinition } from '../template-registry';

const defaultLayout = {
  pageSize: 'letter' as const, orientation: 'portrait' as const,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  header: true, footer: true, pageNumbers: true,
};
const noApproval = { required: false, approverRoles: [], requiredApprovals: 0 };
const assetApproval = { required: true, approverRoles: ['asset_manager', 'admin'], requiredApprovals: 1 };

function s(key: string, label: string, required = true, lockable = true) {
  return { key, label, required, lockable, contentType: 'richtext' as const, defaultContent: `<p>[${label} content]</p>` };
}
function v(key: string, label: string, type: 'text' | 'date' | 'number' | 'currency' | 'entity_ref' = 'text', required = true) {
  return { key, label, type, required, lockable: false };
}

export const assetsTemplates: DocumentTemplateDefinition[] = [
  {
    id: 'asset-checkout-form', catalogNumber: 87, slug: 'assets/checkout-form',
    name: 'Asset Checkout Form', description: 'Equipment checkout and responsibility form.',
    department: 'assets', team: 'Inventory', category: 'form',
    tags: ['checkout', 'equipment', 'form'], icon: 'ClipboardCheck',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['asset', 'reservation'],
    contentSchema: {
      sections: [s('header', 'Checkout Header'), s('asset_details', 'Asset Details'), s('condition', 'Condition at Checkout'), s('terms', 'Responsibility Terms'), s('signatures', 'Signatures')],
      variables: [v('asset_name', 'Asset'), v('asset_id', 'Asset ID'), v('checkout_date', 'Checkout Date', 'date'), v('return_date', 'Expected Return', 'date'), v('checked_out_by', 'Checked Out By'), v('approved_by', 'Approved By')],
      layout: defaultLayout,
    },
    approvalConfig: assetApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'equipment-inspection-report', catalogNumber: 88, slug: 'assets/inspection-report',
    name: 'Equipment Inspection Report', description: 'Detailed equipment condition and safety inspection.',
    department: 'assets', team: 'Maintenance', category: 'report',
    tags: ['inspection', 'equipment', 'condition', 'safety'], icon: 'Search',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['inspection'],
    contentSchema: {
      sections: [s('header', 'Inspection Header'), s('equipment_info', 'Equipment Information'), s('checklist', 'Inspection Checklist'), s('findings', 'Findings'), s('recommendations', 'Recommendations'), s('signatures', 'Inspector Signature')],
      variables: [v('asset_name', 'Equipment'), v('asset_id', 'Asset ID'), v('inspection_date', 'Inspection Date', 'date'), v('inspector', 'Inspector'), v('result', 'Overall Result (Pass/Fail/Conditional)')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'maintenance-work-order', catalogNumber: 89, slug: 'assets/maintenance-work-order',
    name: 'Maintenance Work Order', description: 'Equipment maintenance and repair work order.',
    department: 'assets', team: 'Maintenance', category: 'form',
    tags: ['maintenance', 'repair', 'work-order'], icon: 'Wrench',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['maintenance'],
    contentSchema: {
      sections: [s('header', 'Work Order Header'), s('equipment', 'Equipment Details'), s('issue', 'Issue Description'), s('work_performed', 'Work Performed'), s('parts', 'Parts Used'), s('completion', 'Completion Notes')],
      variables: [v('wo_number', 'Work Order #'), v('asset_name', 'Equipment'), v('request_date', 'Request Date', 'date'), v('priority', 'Priority'), v('assigned_to', 'Assigned To'), v('estimated_cost', 'Estimated Cost', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: assetApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'asset-transfer-form', catalogNumber: 90, slug: 'assets/transfer-form',
    name: 'Asset Transfer Form', description: 'Asset transfer between locations or departments.',
    department: 'assets', team: 'Inventory', category: 'form',
    tags: ['transfer', 'asset', 'relocation'], icon: 'ArrowRightLeft',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['asset_transfer'],
    contentSchema: {
      sections: [s('header', 'Transfer Header'), s('asset_details', 'Asset Details'), s('from', 'Transfer From'), s('to', 'Transfer To'), s('condition', 'Condition at Transfer'), s('signatures', 'Signatures')],
      variables: [v('asset_name', 'Asset'), v('asset_id', 'Asset ID'), v('transfer_date', 'Transfer Date', 'date'), v('from_location', 'From Location'), v('to_location', 'To Location'), v('transferred_by', 'Transferred By')],
      layout: defaultLayout,
    },
    approvalConfig: assetApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'depreciation-schedule', catalogNumber: 91, slug: 'assets/depreciation-schedule',
    name: 'Depreciation Schedule', description: 'Asset depreciation schedule and book value report.',
    department: 'assets', team: 'Finance', category: 'report',
    tags: ['depreciation', 'schedule', 'book-value'], icon: 'TrendingDown',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['asset'],
    contentSchema: {
      sections: [s('header', 'Schedule Header'), s('asset_info', 'Asset Information'), s('depreciation_table', 'Depreciation Table'), s('summary', 'Summary')],
      variables: [v('asset_name', 'Asset'), v('purchase_date', 'Purchase Date', 'date'), v('purchase_cost', 'Purchase Cost', 'currency'), v('useful_life', 'Useful Life (years)', 'number'), v('salvage_value', 'Salvage Value', 'currency'), v('method', 'Depreciation Method')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'equipment-rental-agreement', catalogNumber: 92, slug: 'assets/rental-agreement',
    name: 'Equipment Rental Agreement', description: 'Equipment rental terms and conditions.',
    department: 'assets', team: 'Rental', category: 'agreement',
    tags: ['rental', 'equipment', 'agreement'], icon: 'Key',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['asset', 'reservation'],
    contentSchema: {
      sections: [s('header', 'Agreement Header'), s('parties', 'Parties'), s('equipment', 'Equipment Details'), s('rental_period', 'Rental Period'), s('fees', 'Fees & Payment'), s('insurance', 'Insurance & Liability'), s('return_condition', 'Return Conditions'), s('signatures', 'Signatures')],
      variables: [v('renter_name', 'Renter'), v('equipment_name', 'Equipment'), v('start_date', 'Start Date', 'date'), v('end_date', 'End Date', 'date'), v('daily_rate', 'Daily Rate', 'currency'), v('deposit', 'Security Deposit', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: assetApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'kit-assembly-checklist', catalogNumber: 93, slug: 'assets/kit-assembly',
    name: 'Kit Assembly Checklist', description: 'Checklist for assembling equipment kits.',
    department: 'assets', team: 'Inventory', category: 'checklist',
    tags: ['kit', 'assembly', 'checklist'], icon: 'ListChecks',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['asset_kit'],
    contentSchema: {
      sections: [s('header', 'Kit Header'), s('components', 'Kit Components'), s('verification', 'Verification Checklist'), s('notes', 'Notes', false)],
      variables: [v('kit_name', 'Kit Name'), v('kit_id', 'Kit ID'), v('assembled_by', 'Assembled By'), v('assembly_date', 'Assembly Date', 'date'), v('event_name', 'For Event/Project', 'text', false)],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'damage-report', catalogNumber: 94, slug: 'assets/damage-report',
    name: 'Damage Report', description: 'Equipment damage documentation and claim form.',
    department: 'assets', team: 'Claims', category: 'report',
    tags: ['damage', 'report', 'claim', 'equipment'], icon: 'AlertTriangle',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['asset'],
    contentSchema: {
      sections: [s('header', 'Report Header'), s('asset_info', 'Asset Information'), s('damage_description', 'Damage Description'), s('circumstances', 'Circumstances'), s('photos', 'Photo Documentation'), s('repair_estimate', 'Repair Estimate'), s('signatures', 'Signatures')],
      variables: [v('asset_name', 'Asset'), v('asset_id', 'Asset ID'), v('damage_date', 'Damage Date', 'date'), v('reported_by', 'Reported By'), v('estimated_repair', 'Estimated Repair Cost', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: assetApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'inventory-audit-report', catalogNumber: 95, slug: 'assets/inventory-audit',
    name: 'Inventory Audit Report', description: 'Physical inventory count and reconciliation report.',
    department: 'assets', team: 'Inventory', category: 'report',
    tags: ['inventory', 'audit', 'count', 'reconciliation'], icon: 'ClipboardList',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: [],
    contentSchema: {
      sections: [s('header', 'Audit Header'), s('summary', 'Audit Summary'), s('discrepancies', 'Discrepancies'), s('adjustments', 'Recommended Adjustments'), s('signatures', 'Auditor Signatures')],
      variables: [v('audit_date', 'Audit Date', 'date'), v('location', 'Location'), v('auditor', 'Auditor'), v('total_items', 'Total Items Counted', 'number'), v('discrepancy_count', 'Discrepancies Found', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: assetApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
  {
    id: 'equipment-return-checklist', catalogNumber: 96, slug: 'assets/return-checklist',
    name: 'Equipment Return Checklist', description: 'Equipment return condition verification checklist.',
    department: 'assets', team: 'Inventory', category: 'checklist',
    tags: ['return', 'checklist', 'condition', 'equipment'], icon: 'RotateCcw',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['reservation'],
    contentSchema: {
      sections: [s('header', 'Return Header'), s('items', 'Items Returned'), s('condition', 'Condition Assessment'), s('missing_damaged', 'Missing / Damaged Items'), s('signatures', 'Signatures')],
      variables: [v('reservation_id', 'Reservation #'), v('return_date', 'Return Date', 'date'), v('returned_by', 'Returned By'), v('received_by', 'Received By')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
];
