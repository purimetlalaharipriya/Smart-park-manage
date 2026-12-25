import { hashPasswordLocal } from './crypto';
import type { SmartParkDB } from './idb';

function svgCardDataUrl(title: string, subtitle: string, bgStart: string, bgEnd: string, accent: string): string {
  const safeTitle = title.replace(/[<>&"']/g, '');
  const safeSub = subtitle.replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="960" height="540" fill="url(#g)"/>
    <circle cx="150" cy="110" r="170" fill="${accent}" fill-opacity="0.16"/>
    <circle cx="830" cy="430" r="210" fill="${accent}" fill-opacity="0.14"/>
    <path d="M0 420 Q240 350 480 410 T960 390 L960 540 L0 540 Z" fill="#0f3d21" fill-opacity="0.45"/>
    <path d="M0 465 Q300 410 600 460 T960 445 L960 540 L0 540 Z" fill="#0a2916" fill-opacity="0.55"/>
    <g fill="#dcfce7" fill-opacity="0.9">
      <circle cx="130" cy="365" r="28"/><rect x="125" y="388" width="10" height="32" rx="4"/>
      <circle cx="185" cy="378" r="21"/><rect x="181" y="396" width="8" height="26" rx="4"/>
      <circle cx="820" cy="350" r="32"/><rect x="815" y="378" width="10" height="36" rx="4"/>
    </g>
    <rect x="70" y="185" width="820" height="150" rx="22" fill="#0f2f1c" fill-opacity="0.48" stroke="#dcfce7" stroke-opacity="0.3"/>
    <text x="480" y="252" text-anchor="middle" font-family="system-ui,Segoe UI,Arial,sans-serif" font-size="40" font-weight="700" fill="#ffffff">${safeTitle}</text>
    <text x="480" y="298" text-anchor="middle" font-family="system-ui,Segoe UI,Arial,sans-serif" font-size="22" fill="#dcfce7">${safeSub}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function daysAgo(days: number, hours = 10): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hours, 15, 0, 0);
  return d.toISOString();
}

export async function createSeedDatabase(): Promise<SmartParkDB> {
  const adminPwd = await hashPasswordLocal('Admin@1234');
  const staffPwd = await hashPasswordLocal('Staff@1234');
  const citizenPwd = await hashPasswordLocal('Citizen@1234');
  const year = new Date().getUTCFullYear();

  const adminId = 'usr-admin-001';
  const staff1Id = 'usr-staff-001';
  const staff2Id = 'usr-staff-002';
  const citizenId = 'usr-visitor-001';

  const park1Id = 'park-emerald-001';
  const park2Id = 'park-oakridge-002';
  const park3Id = 'park-greenway-003';

  const cWaste = 'cat-01';
  const cLight = 'cat-02';
  const cBench = 'cat-03';
  const cPlay = 'cat-04';
  const cGarden = 'cat-05';
  const cPath = 'cat-06';
  const cWater = 'cat-07';
  const cDrain = 'cat-08';
  const cTree = 'cat-09';
  const cOther = 'cat-10';

  const now = new Date().toISOString();

  return {
    version: 1,
    sequences: { [year]: 5 },
    users: [
      {
        id: adminId,
        email: 'admin@smartpark.demo',
        passwordHash: adminPwd,
        fullName: 'Dr. Kavya Rao',
        phone: '+91 98450 10001',
        address: 'Municipal Parks HQ, Civic Center',
        bio: 'Chief Parks Maintenance Administrator',
        role: 'ADMIN',
        isActive: true,
        createdAt: daysAgo(120),
        updatedAt: now,
        staffProfile: null,
      },
      {
        id: staff1Id,
        email: 'staff@smartpark.demo',
        passwordHash: staffPwd,
        fullName: 'Ramesh Kumar',
        phone: '+91 98450 20011',
        address: 'Central Maintenance Yard',
        bio: 'Field technician specializing in electrical lighting and fixtures',
        role: 'STAFF',
        isActive: true,
        createdAt: daysAgo(110),
        updatedAt: now,
        staffProfile: {
          employeeCode: 'SP-101',
          department: 'Electrical & Fixtures',
          specialization: 'Street Lighting & Safety',
          isAvailable: true,
          zone: 'Central District',
        },
      },
      {
        id: staff2Id,
        email: 'priya.staff@smartpark.demo',
        passwordHash: staffPwd,
        fullName: 'Priya Nair',
        phone: '+91 98450 20022',
        address: 'West Zone Parks Depot',
        bio: 'Grounds and horticulture supervisor',
        role: 'STAFF',
        isActive: true,
        createdAt: daysAgo(95),
        updatedAt: now,
        staffProfile: {
          employeeCode: 'SP-102',
          department: 'Horticulture & Civil',
          specialization: 'Benches, Pathways & Gardens',
          isAvailable: true,
          zone: 'West Zone',
        },
      },
      {
        id: citizenId,
        email: 'citizen@smartpark.demo',
        passwordHash: citizenPwd,
        fullName: 'Asha Verma',
        phone: '+91 98450 30099',
        address: '42 Lakeside Residency, Sector 4',
        bio: 'Regular morning walker and park volunteer',
        role: 'VISITOR',
        isActive: true,
        createdAt: daysAgo(60),
        updatedAt: now,
        staffProfile: null,
      },
    ],
    parks: [
      {
        id: park1Id,
        name: 'Emerald Lake Botanical Park',
        slug: 'emerald-lake-botanical-park',
        description:
          'A sprawling 42-acre civic sanctuary featuring a tranquil walking loop around Emerald Lake, curated botanical gardens, shaded pavilions, and family picnic lawns.',
        address: '120 Lakeside Boulevard, Sector 4',
        locationLabel: 'Central District',
        areaAcres: 42.5,
        openingHours: '5:30 AM – 9:00 PM Daily',
        facilities: 'Walking Track, Botanical Conservatory, Drinking Fountains, Restrooms, Kids Play Zone, Amphitheatre',
        latitude: 12.9716,
        longitude: 77.5946,
        isActive: true,
        createdAt: daysAgo(150),
        updatedAt: daysAgo(10),
      },
      {
        id: park2Id,
        name: 'Oakridge Community & Playground Park',
        slug: 'oakridge-community-playground-park',
        description:
          'Neighborhood park designed for families and seniors, anchored by inclusive playground equipment, lighted fitness courts, and mature oak-lined promenades.',
        address: '45 Oakridge Avenue, West End',
        locationLabel: 'West Zone',
        areaAcres: 18.0,
        openingHours: '6:00 AM – 8:30 PM Daily',
        facilities: 'Inclusive Playground, Senior Fitness Area, Benches, LED Track Lighting, Parking',
        latitude: 12.9611,
        longitude: 77.5712,
        isActive: true,
        createdAt: daysAgo(140),
        updatedAt: daysAgo(12),
      },
      {
        id: park3Id,
        name: 'Greenway Heritage Trail & Gardens',
        slug: 'greenway-heritage-trail-gardens',
        description:
          'A lush linear park connecting three residential quarters with native pollinator beds, cycling lanes, rain-garden drainage basins, and heritage stone seating.',
        address: '88 Greenway Corridor, Eastside',
        locationLabel: 'East Zone',
        areaAcres: 27.3,
        openingHours: '5:00 AM – 9:30 PM Daily',
        facilities: 'Cycling Lane, Rain Gardens, Solar Lighting, Composting Station, Dog-Friendly Zone',
        latitude: 12.9822,
        longitude: 77.6245,
        isActive: true,
        createdAt: daysAgo(130),
        updatedAt: daysAgo(15),
      },
    ],
    parkImages: [
      {
        id: 'pimg-1',
        parkId: park1Id,
        url: svgCardDataUrl('Emerald Lake Botanical Park', '42.5 Acres • Central District • Lakeside Loop', '#14532d', '#16a34a', '#86efac'),
        originalName: 'emerald-lake-overview.svg',
        caption: 'Lakeside walking track and botanical conservatory',
        storageProvider: 'indexeddb',
        createdAt: daysAgo(150),
      },
      {
        id: 'pimg-2',
        parkId: park2Id,
        url: svgCardDataUrl('Oakridge Community Park', '18 Acres • West Zone • Inclusive Playground', '#166534', '#0d9488', '#bbf7d0'),
        originalName: 'oakridge-playground.svg',
        caption: 'Family playground and shaded promenade',
        storageProvider: 'indexeddb',
        createdAt: daysAgo(140),
      },
      {
        id: 'pimg-3',
        parkId: park3Id,
        url: svgCardDataUrl('Greenway Heritage Trail', '27.3 Acres • East Zone • Cycling & Gardens', '#14532d', '#15803d', '#4ade80'),
        originalName: 'greenway-trail.svg',
        caption: 'Native pollinator beds and heritage corridor',
        storageProvider: 'indexeddb',
        createdAt: daysAgo(130),
      },
    ],
    categories: [
      { id: cWaste, name: 'Waste Management', slug: 'waste-management', description: 'Overflowing bins, littering, illegal dumping, and sanitation issues.', icon: 'Trash2', sortOrder: 1, isActive: true },
      { id: cLight, name: 'Broken Street Lights', slug: 'broken-street-lights', description: 'Dark pathways, flickering lamps, damaged poles, or wiring hazards.', icon: 'Lightbulb', sortOrder: 2, isActive: true },
      { id: cBench, name: 'Damaged Benches', slug: 'damaged-benches', description: 'Broken slats, loose bolts, rusted frames, or vandalized seating.', icon: 'Armchair', sortOrder: 3, isActive: true },
      { id: cPlay, name: 'Playground Equipment', slug: 'playground-equipment', description: 'Unsafe swings, slides, climbing frames, or damaged safety surfacing.', icon: 'FerrisWheel', sortOrder: 4, isActive: true },
      { id: cGarden, name: 'Garden Maintenance', slug: 'garden-maintenance', description: 'Overgrown lawns, damaged flowerbeds, weeds, or dry plantings.', icon: 'Flower2', sortOrder: 5, isActive: true },
      { id: cPath, name: 'Damaged Pathways', slug: 'damaged-pathways', description: 'Cracked paving, potholes, uneven tiles, or obstructed walking tracks.', icon: 'Route', sortOrder: 6, isActive: true },
      { id: cWater, name: 'Water Leakage', slug: 'water-leakage', description: 'Leaking drinking fountains, burst irrigation pipes, or faulty valves.', icon: 'Droplets', sortOrder: 7, isActive: true },
      { id: cDrain, name: 'Drainage Problems', slug: 'drainage-problems', description: 'Clogged drains, standing water, muddy flooding, or broken grates.', icon: 'Waves', sortOrder: 8, isActive: true },
      { id: cTree, name: 'Tree Maintenance', slug: 'tree-maintenance', description: 'Fallen branches, leaning trees, pest infestations, or pruning needs.', icon: 'Trees', sortOrder: 9, isActive: true },
      { id: cOther, name: 'Other Issues', slug: 'other-issues', description: 'Signage, fencing, restrooms, security concerns, or general maintenance.', icon: 'AlertCircle', sortOrder: 10, isActive: true },
    ],
    complaints: [
      {
        id: 'cmp-001',
        trackingId: `SPM-${year}-00001`,
        visitorId: citizenId,
        parkId: park1Id,
        categoryId: cLight,
        assignedStaffId: staff1Id,
        title: 'Dark pathway LED poles near Gate 2',
        description: 'Three solar LED lamps along the north jogging loop have been off after dusk, making evening walks unsafe for seniors and joggers.',
        locationInPark: 'North jogging track, poles #4 to #6',
        priority: 'HIGH',
        status: 'CLOSED',
        rejectionReason: null,
        reworkReason: null,
        resolutionSummary: 'Replaced failed LED driver units on poles #4–#6 and checked dusk sensor calibration.',
        submittedAt: daysAgo(18, 19),
        assignedAt: daysAgo(17, 9),
        startedAt: daysAgo(17, 14),
        resolvedAt: daysAgo(16, 17),
        closedAt: daysAgo(15, 11),
        updatedAt: daysAgo(15, 11),
      },
      {
        id: 'cmp-002',
        trackingId: `SPM-${year}-00002`,
        visitorId: citizenId,
        parkId: park2Id,
        categoryId: cBench,
        assignedStaffId: staff2Id,
        title: 'Broken wooden slats on shaded bench',
        description: 'Two backrest slats are cracked with loose bolts protruding near the inclusive playground seating alcove.',
        locationInPark: 'West edge of kids playground gazebo',
        priority: 'HIGH',
        status: 'RESOLVED_PENDING_VERIFICATION',
        rejectionReason: null,
        reworkReason: null,
        resolutionSummary: 'Removed damaged slats, installed treated teak replacements with stainless carriage bolts, and sealed wood.',
        submittedAt: daysAgo(6, 8),
        assignedAt: daysAgo(5, 10),
        startedAt: daysAgo(4, 9),
        resolvedAt: daysAgo(1, 16),
        closedAt: null,
        updatedAt: daysAgo(1, 16),
      },
      {
        id: 'cmp-003',
        trackingId: `SPM-${year}-00003`,
        visitorId: citizenId,
        parkId: park1Id,
        categoryId: cWater,
        assignedStaffId: staff1Id,
        title: 'Leaking irrigation valve flooding lawn',
        description: 'Continuous water seepage near the rose garden sprinkler hub is forming puddles over the stone walkway.',
        locationInPark: 'Rose Garden east valve pit',
        priority: 'CRITICAL',
        status: 'IN_PROGRESS',
        rejectionReason: null,
        reworkReason: null,
        resolutionSummary: null,
        submittedAt: daysAgo(3, 7),
        assignedAt: daysAgo(3, 10),
        startedAt: daysAgo(2, 9),
        resolvedAt: null,
        closedAt: null,
        updatedAt: daysAgo(1, 12),
      },
      {
        id: 'cmp-004',
        trackingId: `SPM-${year}-00004`,
        visitorId: citizenId,
        parkId: park3Id,
        categoryId: cWaste,
        assignedStaffId: staff2Id,
        title: 'Overflowing recycling bins after weekend',
        description: 'Dual waste and compost bins beside the heritage stone pavilion are full and attracting stray dogs.',
        locationInPark: 'Greenway Mile Marker 2 pavilion',
        priority: 'MEDIUM',
        status: 'ASSIGNED',
        rejectionReason: null,
        reworkReason: null,
        resolutionSummary: null,
        submittedAt: daysAgo(2, 9),
        assignedAt: daysAgo(1, 11),
        startedAt: null,
        resolvedAt: null,
        closedAt: null,
        updatedAt: daysAgo(1, 11),
      },
      {
        id: 'cmp-005',
        trackingId: `SPM-${year}-00005`,
        visitorId: citizenId,
        parkId: park2Id,
        categoryId: cPath,
        assignedStaffId: null,
        title: 'Cracked paving tiles creating trip hazard',
        description: 'Tree roots pushed up four interlock tiles on the main stroller entrance ramp.',
        locationInPark: 'Oakridge South Gate ramp',
        priority: 'MEDIUM',
        status: 'SUBMITTED',
        rejectionReason: null,
        reworkReason: null,
        resolutionSummary: null,
        submittedAt: daysAgo(1, 8),
        assignedAt: null,
        startedAt: null,
        resolvedAt: null,
        closedAt: null,
        updatedAt: daysAgo(1, 8),
      },
    ],
    assignments: [
      {
        id: 'asg-001',
        complaintId: 'cmp-001',
        staffId: staff1Id,
        staffName: 'Ramesh Kumar',
        staffCode: 'SP-101',
        assignedByName: 'Dr. Kavya Rao',
        notes: 'Check poles 4, 5, and 6 before dusk.',
        status: 'COMPLETED',
        assignedAt: daysAgo(17, 9),
        acceptedAt: daysAgo(17, 14),
        completedAt: daysAgo(15, 11),
        isCurrent: true,
      },
      {
        id: 'asg-002',
        complaintId: 'cmp-002',
        staffId: staff2Id,
        staffName: 'Priya Nair',
        staffCode: 'SP-102',
        assignedByName: 'Dr. Kavya Rao',
        notes: 'Replace cracked slats and secure protruding bolts.',
        status: 'ACCEPTED',
        assignedAt: daysAgo(5, 10),
        acceptedAt: daysAgo(4, 9),
        completedAt: null,
        isCurrent: true,
      },
      {
        id: 'asg-003',
        complaintId: 'cmp-003',
        staffId: staff1Id,
        staffName: 'Ramesh Kumar',
        staffCode: 'SP-101',
        assignedByName: 'Dr. Kavya Rao',
        notes: 'Shut branch valve first if leak worsens.',
        status: 'ACCEPTED',
        assignedAt: daysAgo(3, 10),
        acceptedAt: daysAgo(2, 9),
        completedAt: null,
        isCurrent: true,
      },
      {
        id: 'asg-004',
        complaintId: 'cmp-004',
        staffId: staff2Id,
        staffName: 'Priya Nair',
        staffCode: 'SP-102',
        assignedByName: 'Dr. Kavya Rao',
        notes: 'Clear bins and inspect lid latches.',
        status: 'ACTIVE',
        assignedAt: daysAgo(1, 11),
        acceptedAt: null,
        completedAt: null,
        isCurrent: true,
      },
    ],
    complaintImages: [
      {
        id: 'cimg-1',
        complaintId: 'cmp-001',
        stage: 'ORIGINAL',
        url: svgCardDataUrl('BEFORE — Dark Pathway Lamps', 'Poles #4–#6 unlit near Gate 2 at 7:15 PM', '#1e293b', '#475569', '#f59e0b'),
        originalName: 'before-lamps.svg',
        mimeType: 'image/svg+xml',
        sizeBytes: 18400,
        width: 960,
        height: 540,
        caption: 'Reported unlit LED walkway lamps',
        storageProvider: 'indexeddb',
        createdAt: daysAgo(18, 19),
      },
      {
        id: 'cimg-2',
        complaintId: 'cmp-001',
        stage: 'COMPLETION',
        url: svgCardDataUrl('AFTER — Pathway Fully Lit', 'New LED drivers & calibrated sensors installed', '#14532d', '#22c55e', '#fef08a'),
        originalName: 'after-lamps.svg',
        mimeType: 'image/svg+xml',
        sizeBytes: 19200,
        width: 960,
        height: 540,
        caption: 'Verified all 3 poles glowing steadily after dusk',
        storageProvider: 'indexeddb',
        createdAt: daysAgo(16, 17),
      },
      {
        id: 'cimg-3',
        complaintId: 'cmp-002',
        stage: 'ORIGINAL',
        url: svgCardDataUrl('BEFORE — Damaged Bench Slats', 'Cracked slats with loose bolt near playground', '#7c2d12', '#b45309', '#fed7aa'),
        originalName: 'before-bench.svg',
        mimeType: 'image/svg+xml',
        sizeBytes: 17100,
        width: 960,
        height: 540,
        caption: 'Broken wooden slats before repair',
        storageProvider: 'indexeddb',
        createdAt: daysAgo(6, 8),
      },
      {
        id: 'cimg-4',
        complaintId: 'cmp-002',
        stage: 'COMPLETION',
        url: svgCardDataUrl('AFTER — Bench Restored', 'Treated teak slats & stainless bolts fitted', '#14532d', '#16a34a', '#bbf7d0'),
        originalName: 'after-bench.svg',
        mimeType: 'image/svg+xml',
        sizeBytes: 17800,
        width: 960,
        height: 540,
        caption: 'Ready for administrator verification',
        storageProvider: 'indexeddb',
        createdAt: daysAgo(1, 16),
      },
    ],
    history: [
      { id: 'h-1', complaintId: 'cmp-001', actorId: citizenId, actorRole: 'VISITOR', actorName: 'Asha Verma', fromStatus: null, toStatus: 'SUBMITTED', eventType: 'COMPLAINT_SUBMITTED', note: 'Submitted for Emerald Lake Botanical Park (Broken Street Lights).', isPublic: true, createdAt: daysAgo(18, 19) },
      { id: 'h-2', complaintId: 'cmp-001', actorId: adminId, actorRole: 'ADMIN', actorName: 'Dr. Kavya Rao', fromStatus: 'SUBMITTED', toStatus: 'ASSIGNED', eventType: 'STAFF_ASSIGNED', note: 'Assigned to Ramesh Kumar. Check poles 4, 5, and 6 before dusk.', isPublic: true, createdAt: daysAgo(17, 9) },
      { id: 'h-3', complaintId: 'cmp-001', actorId: staff1Id, actorRole: 'STAFF', actorName: 'Ramesh Kumar', fromStatus: 'ASSIGNED', toStatus: 'IN_PROGRESS', eventType: 'WORK_STARTED', note: 'Task accepted and diagnostic inspection started.', isPublic: true, createdAt: daysAgo(17, 14) },
      { id: 'h-4', complaintId: 'cmp-001', actorId: staff1Id, actorRole: 'STAFF', actorName: 'Ramesh Kumar', fromStatus: 'IN_PROGRESS', toStatus: 'RESOLVED_PENDING_VERIFICATION', eventType: 'RESOLUTION_SUBMITTED', note: 'Replaced failed LED driver units on poles #4–#6 and checked dusk sensor calibration.', isPublic: true, createdAt: daysAgo(16, 17) },
      { id: 'h-5', complaintId: 'cmp-001', actorId: adminId, actorRole: 'ADMIN', actorName: 'Dr. Kavya Rao', fromStatus: 'RESOLVED_PENDING_VERIFICATION', toStatus: 'CLOSED', eventType: 'RESOLUTION_APPROVED', note: 'Verified during evening inspection — all lamps working cleanly.', isPublic: true, createdAt: daysAgo(15, 11) },

      { id: 'h-6', complaintId: 'cmp-002', actorId: citizenId, actorRole: 'VISITOR', actorName: 'Asha Verma', fromStatus: null, toStatus: 'SUBMITTED', eventType: 'COMPLAINT_SUBMITTED', note: 'Submitted for Oakridge Community & Playground Park (Damaged Benches).', isPublic: true, createdAt: daysAgo(6, 8) },
      { id: 'h-7', complaintId: 'cmp-002', actorId: adminId, actorRole: 'ADMIN', actorName: 'Dr. Kavya Rao', fromStatus: 'SUBMITTED', toStatus: 'ASSIGNED', eventType: 'STAFF_ASSIGNED', note: 'Assigned to Priya Nair.', isPublic: true, createdAt: daysAgo(5, 10) },
      { id: 'h-8', complaintId: 'cmp-002', actorId: staff2Id, actorRole: 'STAFF', actorName: 'Priya Nair', fromStatus: 'ASSIGNED', toStatus: 'IN_PROGRESS', eventType: 'WORK_STARTED', note: 'Bench cordoned off and replacement slats cut.', isPublic: true, createdAt: daysAgo(4, 9) },
      { id: 'h-9', complaintId: 'cmp-002', actorId: staff2Id, actorRole: 'STAFF', actorName: 'Priya Nair', fromStatus: 'IN_PROGRESS', toStatus: 'RESOLVED_PENDING_VERIFICATION', eventType: 'RESOLUTION_SUBMITTED', note: 'Installed treated teak slats with stainless carriage bolts and sealed wood.', isPublic: true, createdAt: daysAgo(1, 16) },

      { id: 'h-10', complaintId: 'cmp-003', actorId: citizenId, actorRole: 'VISITOR', actorName: 'Asha Verma', fromStatus: null, toStatus: 'SUBMITTED', eventType: 'COMPLAINT_SUBMITTED', note: 'Urgent water leakage reported near Rose Garden valve pit.', isPublic: true, createdAt: daysAgo(3, 7) },
      { id: 'h-11', complaintId: 'cmp-003', actorId: adminId, actorRole: 'ADMIN', actorName: 'Dr. Kavya Rao', fromStatus: 'SUBMITTED', toStatus: 'ASSIGNED', eventType: 'STAFF_ASSIGNED', note: 'Assigned to Ramesh Kumar (Critical priority).', isPublic: true, createdAt: daysAgo(3, 10) },
      { id: 'h-12', complaintId: 'cmp-003', actorId: staff1Id, actorRole: 'STAFF', actorName: 'Ramesh Kumar', fromStatus: 'ASSIGNED', toStatus: 'IN_PROGRESS', eventType: 'WORK_STARTED', note: 'Isolated branch valve and awaiting gasket replacement.', isPublic: true, createdAt: daysAgo(2, 9) },

      { id: 'h-13', complaintId: 'cmp-004', actorId: citizenId, actorRole: 'VISITOR', actorName: 'Asha Verma', fromStatus: null, toStatus: 'SUBMITTED', eventType: 'COMPLAINT_SUBMITTED', note: 'Overflowing recycling bins reported at Greenway Mile Marker 2.', isPublic: true, createdAt: daysAgo(2, 9) },
      { id: 'h-14', complaintId: 'cmp-004', actorId: adminId, actorRole: 'ADMIN', actorName: 'Dr. Kavya Rao', fromStatus: 'SUBMITTED', toStatus: 'ASSIGNED', eventType: 'STAFF_ASSIGNED', note: 'Assigned to Priya Nair.', isPublic: true, createdAt: daysAgo(1, 11) },

      { id: 'h-15', complaintId: 'cmp-005', actorId: citizenId, actorRole: 'VISITOR', actorName: 'Asha Verma', fromStatus: null, toStatus: 'SUBMITTED', eventType: 'COMPLAINT_SUBMITTED', note: 'Cracked paving tiles reported at Oakridge South Gate ramp.', isPublic: true, createdAt: daysAgo(1, 8) },
    ],
    resolutions: [
      {
        id: 'res-001',
        complaintId: 'cmp-001',
        submittedByName: 'Ramesh Kumar',
        summary: 'Replaced failed LED driver units on poles #4–#6 and checked dusk sensor calibration.',
        materialsUsed: '3x LED Drivers, waterproof connectors',
        workHours: 2.5,
        verificationStatus: 'APPROVED',
        verifiedByName: 'Dr. Kavya Rao',
        verificationNote: 'Verified during evening inspection — all lamps working cleanly.',
        submittedAt: daysAgo(16, 17),
        verifiedAt: daysAgo(15, 11),
      },
      {
        id: 'res-002',
        complaintId: 'cmp-002',
        submittedByName: 'Priya Nair',
        summary: 'Removed damaged slats, installed treated teak replacements with stainless carriage bolts, and sealed wood.',
        materialsUsed: '2x Teak slats, 8x SS bolts',
        workHours: 1.5,
        verificationStatus: 'PENDING',
        verifiedByName: null,
        verificationNote: null,
        submittedAt: daysAgo(1, 16),
        verifiedAt: null,
      },
    ],
    notifications: [
      {
        id: 'ntf-1',
        userId: adminId,
        complaintId: 'cmp-002',
        trackingId: `SPM-${year}-00002`,
        type: 'VERIFICATION_REQUIRED',
        title: 'Resolution Pending Verification',
        message: `Priya Nair submitted completion proof for SPM-${year}-00002. Please inspect before/after photos.`,
        isRead: false,
        readAt: null,
        createdAt: daysAgo(1, 16),
      },
      {
        id: 'ntf-2',
        userId: adminId,
        complaintId: 'cmp-005',
        trackingId: `SPM-${year}-00005`,
        type: 'NEW_COMPLAINT',
        title: 'New Park Complaint Received',
        message: `SPM-${year}-00005: "Cracked paving tiles creating trip hazard" at Oakridge Community Park.`,
        isRead: false,
        readAt: null,
        createdAt: daysAgo(1, 8),
      },
      {
        id: 'ntf-3',
        userId: citizenId,
        complaintId: 'cmp-001',
        trackingId: `SPM-${year}-00001`,
        type: 'COMPLAINT_RESOLVED',
        title: 'Complaint Resolved & Closed',
        message: `Your complaint SPM-${year}-00001 ("Dark pathway LED poles near Gate 2") was verified and closed.`,
        isRead: false,
        readAt: null,
        createdAt: daysAgo(15, 11),
      },
      {
        id: 'ntf-4',
        userId: staff2Id,
        complaintId: 'cmp-004',
        trackingId: `SPM-${year}-00004`,
        type: 'TASK_ASSIGNED',
        title: 'New Maintenance Task Assigned',
        message: `Task SPM-${year}-00004 ("Overflowing recycling bins after weekend") has been assigned to you.`,
        isRead: false,
        readAt: null,
        createdAt: daysAgo(1, 11),
      },
    ],
    activityLogs: [
      { id: 'log-1', actorName: 'Dr. Kavya Rao', actorRole: 'ADMIN', action: 'SYSTEM_SEEDED', entityType: 'SYSTEM', entityId: null, details: 'Initial parks, categories, and sample complaints loaded into browser IndexedDB.', createdAt: daysAgo(1, 8) },
      { id: 'log-2', actorName: 'Priya Nair', actorRole: 'STAFF', action: 'SUBMIT_RESOLUTION', entityType: 'COMPLAINT', entityId: 'cmp-002', details: `SPM-${year}-00002 -> RESOLVED_PENDING_VERIFICATION`, createdAt: daysAgo(1, 16) },
      { id: 'log-3', actorName: 'Dr. Kavya Rao', actorRole: 'ADMIN', action: 'APPROVE_RESOLUTION', entityType: 'COMPLAINT', entityId: 'cmp-001', details: `SPM-${year}-00001 verified & closed`, createdAt: daysAgo(15, 11) },
    ],
  };
}
