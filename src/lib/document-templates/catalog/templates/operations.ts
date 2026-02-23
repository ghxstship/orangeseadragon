import type { DocumentTemplateDefinition } from '../template-registry';

const defaultLayout = {
  pageSize: 'letter' as const, orientation: 'portrait' as const,
  margins: { top: 72, right: 72, bottom: 72, left: 72 },
  header: true, footer: true, pageNumbers: true,
};
const noApproval = { required: false, approverRoles: [], requiredApprovals: 0 };
const opsApproval = { required: true, approverRoles: ['operations_manager', 'admin'], requiredApprovals: 1 };

function s(key: string, label: string, required = true, lockable = true) {
  return { key, label, required, lockable, contentType: 'richtext' as const, defaultContent: `<p>[${label} content]</p>` };
}
function v(key: string, label: string, type: 'text' | 'date' | 'number' | 'currency' | 'entity_ref' = 'text', required = true) {
  return { key, label, type, required, lockable: false };
}

export const operationsTemplates: DocumentTemplateDefinition[] = [
  {
    id: 'venue-contract', catalogNumber: 73, slug: 'operations/venue-contract',
    name: 'Venue Contract', description: 'Venue rental and usage agreement.',
    department: 'operations', team: 'Venue Mgmt', category: 'contract',
    tags: ['venue', 'rental', 'contract'], icon: 'Building',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['venue', 'event'],
    contentSchema: {
      sections: [s('header', 'Contract Header'), s('parties', 'Parties'), s('venue_details', 'Venue Details'), s('dates_times', 'Dates & Times'), s('fees', 'Fees & Payment'), s('insurance', 'Insurance Requirements'), s('cancellation', 'Cancellation Policy'), s('rules', 'Venue Rules'), s('signatures', 'Signatures')],
      variables: [v('venue_name', 'Venue'), v('event_name', 'Event'), v('event_date', 'Event Date', 'date'), v('rental_fee', 'Rental Fee', 'currency'), v('deposit', 'Deposit', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: opsApproval, estimatedPages: 4, industryRelevance: ['live_events'],
  },
  {
    id: 'vendor-agreement', catalogNumber: 74, slug: 'operations/vendor-agreement',
    name: 'Vendor Agreement', description: 'Service agreement with external vendors and suppliers.',
    department: 'operations', team: 'Procurement', category: 'agreement',
    tags: ['vendor', 'supplier', 'agreement'], icon: 'Handshake',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['vendor', 'purchase_order'],
    contentSchema: {
      sections: [s('header', 'Agreement Header'), s('parties', 'Parties'), s('services', 'Services'), s('pricing', 'Pricing'), s('delivery', 'Delivery Terms'), s('warranty', 'Warranty'), s('liability', 'Liability'), s('signatures', 'Signatures')],
      variables: [v('vendor_name', 'Vendor'), v('effective_date', 'Effective Date', 'date'), v('total_value', 'Total Value', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: opsApproval, estimatedPages: 3, industryRelevance: ['all'],
  },
  {
    id: 'shipping-manifest', catalogNumber: 75, slug: 'operations/shipping-manifest',
    name: 'Shipping Manifest', description: 'Itemized shipping manifest for freight and cargo.',
    department: 'operations', team: 'Logistics', category: 'form',
    tags: ['shipping', 'manifest', 'freight', 'cargo'], icon: 'Ship',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['shipment'],
    contentSchema: {
      sections: [s('header', 'Manifest Header'), s('shipper', 'Shipper Info'), s('consignee', 'Consignee Info'), s('items', 'Item List'), s('special_instructions', 'Special Instructions', false)],
      variables: [v('manifest_number', 'Manifest #'), v('ship_date', 'Ship Date', 'date'), v('origin', 'Origin'), v('destination', 'Destination'), v('total_weight', 'Total Weight', 'number'), v('total_pieces', 'Total Pieces', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'packing-list', catalogNumber: 76, slug: 'operations/packing-list',
    name: 'Packing List', description: 'Detailed packing list for shipments.',
    department: 'operations', team: 'Logistics', category: 'checklist',
    tags: ['packing', 'list', 'shipment'], icon: 'Package',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['shipment'],
    contentSchema: {
      sections: [s('header', 'Packing List Header'), s('items', 'Packed Items'), s('totals', 'Totals'), s('notes', 'Notes', false)],
      variables: [v('shipment_number', 'Shipment #'), v('pack_date', 'Pack Date', 'date'), v('packed_by', 'Packed By'), v('total_boxes', 'Total Boxes', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'delivery-receipt', catalogNumber: 77, slug: 'operations/delivery-receipt',
    name: 'Delivery Receipt', description: 'Proof of delivery confirmation document.',
    department: 'operations', team: 'Logistics', category: 'receipt',
    tags: ['delivery', 'receipt', 'proof'], icon: 'CheckSquare',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['shipment'],
    contentSchema: {
      sections: [s('header', 'Receipt Header'), s('delivery_details', 'Delivery Details'), s('items', 'Items Delivered'), s('condition', 'Condition Notes'), s('signatures', 'Signatures')],
      variables: [v('delivery_number', 'Delivery #'), v('delivery_date', 'Delivery Date', 'date'), v('delivered_by', 'Delivered By'), v('received_by', 'Received By')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'work-order-doc', catalogNumber: 78, slug: 'operations/work-order',
    name: 'Work Order', description: 'Maintenance or service work order document.',
    department: 'operations', team: 'Maintenance', category: 'form',
    tags: ['work-order', 'maintenance', 'service'], icon: 'Wrench',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['work_order'],
    contentSchema: {
      sections: [s('header', 'Work Order Header'), s('description', 'Work Description'), s('materials', 'Materials Required'), s('labor', 'Labor Estimate'), s('completion', 'Completion Notes'), s('signatures', 'Signatures')],
      variables: [v('wo_number', 'Work Order #'), v('request_date', 'Request Date', 'date'), v('priority', 'Priority'), v('assigned_to', 'Assigned To'), v('estimated_hours', 'Estimated Hours', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: opsApproval, estimatedPages: 1, industryRelevance: ['all'],
  },
  {
    id: 'site-survey-report', catalogNumber: 79, slug: 'operations/site-survey',
    name: 'Site Survey Report', description: 'Venue or site assessment report.',
    department: 'operations', team: 'Venue Mgmt', category: 'report',
    tags: ['site-survey', 'venue', 'assessment'], icon: 'MapPin',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['venue'],
    contentSchema: {
      sections: [s('header', 'Survey Header'), s('venue_overview', 'Venue Overview'), s('capacity', 'Capacity & Layout'), s('technical', 'Technical Infrastructure'), s('access', 'Access & Loading'), s('safety', 'Safety & Compliance'), s('recommendations', 'Recommendations')],
      variables: [v('venue_name', 'Venue'), v('survey_date', 'Survey Date', 'date'), v('surveyor', 'Surveyed By'), v('capacity', 'Capacity', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 4, industryRelevance: ['live_events', 'corporate'],
  },
  {
    id: 'travel-itinerary', catalogNumber: 80, slug: 'operations/travel-itinerary',
    name: 'Travel Itinerary', description: 'Complete travel schedule with flights, hotels, and ground transport.',
    department: 'operations', team: 'Travel', category: 'schedule',
    tags: ['travel', 'itinerary', 'flights', 'hotels'], icon: 'Plane',
    outputFormats: ['pdf', 'email'], readinessStatus: 'ready', entityBindings: ['travel_request'],
    contentSchema: {
      sections: [s('header', 'Itinerary Header'), s('flights', 'Flights'), s('accommodation', 'Accommodation'), s('ground_transport', 'Ground Transportation'), s('schedule', 'Daily Schedule'), s('contacts', 'Emergency Contacts')],
      variables: [v('traveler_name', 'Traveler'), v('trip_purpose', 'Trip Purpose'), v('departure_date', 'Departure', 'date'), v('return_date', 'Return', 'date')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
  {
    id: 'accommodation-roster', catalogNumber: 81, slug: 'operations/accommodation-roster',
    name: 'Accommodation Roster', description: 'Hotel room assignments and check-in/out schedule.',
    department: 'operations', team: 'Travel', category: 'schedule',
    tags: ['accommodation', 'hotel', 'roster'], icon: 'Hotel',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['event'],
    contentSchema: {
      sections: [s('header', 'Roster Header'), s('hotel_info', 'Hotel Information'), s('room_assignments', 'Room Assignments'), s('check_in_out', 'Check-In/Out Schedule'), s('notes', 'Special Requests', false)],
      variables: [v('event_name', 'Event'), v('hotel_name', 'Hotel'), v('check_in', 'Check-In Date', 'date'), v('check_out', 'Check-Out Date', 'date'), v('total_rooms', 'Total Rooms', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['live_events'],
  },
  {
    id: 'ground-transport-schedule', catalogNumber: 82, slug: 'operations/ground-transport',
    name: 'Ground Transport Schedule', description: 'Vehicle and driver schedule for event logistics.',
    department: 'operations', team: 'Travel', category: 'schedule',
    tags: ['transport', 'vehicles', 'drivers', 'schedule'], icon: 'Car',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['event'],
    contentSchema: {
      sections: [s('header', 'Transport Header'), s('vehicles', 'Vehicle Assignments'), s('schedule', 'Pickup/Dropoff Schedule'), s('drivers', 'Driver Contacts'), s('notes', 'Notes', false)],
      variables: [v('event_name', 'Event'), v('event_date', 'Date', 'date'), v('total_vehicles', 'Total Vehicles', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 1, industryRelevance: ['live_events'],
  },
  {
    id: 'catering-order', catalogNumber: 83, slug: 'operations/catering-order',
    name: 'Catering Order', description: 'Catering order with menu, headcount, and dietary requirements.',
    department: 'operations', team: 'Hospitality', category: 'form',
    tags: ['catering', 'food', 'beverage', 'order'], icon: 'UtensilsCrossed',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['catering', 'event'],
    contentSchema: {
      sections: [s('header', 'Order Header'), s('event_details', 'Event Details'), s('menu', 'Menu Selection'), s('dietary', 'Dietary Requirements'), s('logistics', 'Service Logistics'), s('pricing', 'Pricing')],
      variables: [v('event_name', 'Event'), v('event_date', 'Date', 'date'), v('headcount', 'Headcount', 'number'), v('caterer', 'Caterer'), v('total_cost', 'Total Cost', 'currency')],
      layout: defaultLayout,
    },
    approvalConfig: opsApproval, estimatedPages: 2, industryRelevance: ['live_events', 'corporate'],
  },
  {
    id: 'parking-access-plan', catalogNumber: 84, slug: 'operations/parking-access-plan',
    name: 'Parking / Access Plan', description: 'Parking assignments and site access plan.',
    department: 'operations', team: 'Venue Mgmt', category: 'plan',
    tags: ['parking', 'access', 'plan', 'site'], icon: 'ParkingCircle',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['venue', 'event'],
    contentSchema: {
      sections: [s('header', 'Plan Header'), s('parking_zones', 'Parking Zones'), s('access_points', 'Access Points'), s('credentials', 'Credential Requirements'), s('traffic_flow', 'Traffic Flow'), s('emergency_access', 'Emergency Access')],
      variables: [v('event_name', 'Event'), v('venue_name', 'Venue'), v('event_date', 'Date', 'date'), v('total_spaces', 'Total Parking Spaces', 'number')],
      layout: defaultLayout,
    },
    approvalConfig: opsApproval, estimatedPages: 2, industryRelevance: ['live_events'],
  },
  {
    id: 'weather-contingency-plan', catalogNumber: 85, slug: 'operations/weather-contingency',
    name: 'Weather Contingency Plan', description: 'Contingency procedures for adverse weather conditions.',
    department: 'operations', team: 'Operations', category: 'plan',
    tags: ['weather', 'contingency', 'outdoor', 'plan'], icon: 'CloudRain',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['event'],
    contentSchema: {
      sections: [s('header', 'Plan Header'), s('monitoring', 'Weather Monitoring'), s('thresholds', 'Decision Thresholds'), s('scenarios', 'Contingency Scenarios'), s('communication', 'Communication Plan'), s('evacuation', 'Evacuation Procedures')],
      variables: [v('event_name', 'Event'), v('event_date', 'Date', 'date'), v('venue_name', 'Venue'), v('decision_maker', 'Decision Maker')],
      layout: defaultLayout,
    },
    approvalConfig: opsApproval, estimatedPages: 3, industryRelevance: ['live_events'],
  },
  {
    id: 'daily-site-report-doc', catalogNumber: 86, slug: 'operations/daily-site-report',
    name: 'Daily Site Report', description: 'Daily site progress and activity report.',
    department: 'operations', team: 'Site Mgmt', category: 'report',
    tags: ['daily', 'site', 'report', 'progress'], icon: 'FileText',
    outputFormats: ['pdf'], readinessStatus: 'ready', entityBindings: ['daily_site_report'],
    contentSchema: {
      sections: [s('header', 'Report Header'), s('weather', 'Weather Conditions'), s('work_completed', 'Work Completed'), s('issues', 'Issues & Delays'), s('safety', 'Safety Observations'), s('tomorrow', 'Plan for Tomorrow')],
      variables: [v('project_name', 'Project'), v('report_date', 'Date', 'date'), v('report_number', 'Report #'), v('reported_by', 'Reported By')],
      layout: defaultLayout,
    },
    approvalConfig: noApproval, estimatedPages: 2, industryRelevance: ['all'],
  },
];
