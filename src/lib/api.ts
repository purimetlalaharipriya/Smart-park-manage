import type {
  AdminAnalytics,
  ComplaintPriority,
  ComplaintStatus,
  User,
} from '../types';
import { hashPasswordLocal, randomId, verifyPasswordLocal } from './crypto';
import {
  clearDbState,
  readDbState,
  SESSION_KEY,
  writeDbState,
  type SmartParkDB,
  type StoredComplaintImage,
  type StoredUser,
} from './idb';
import { createSeedDatabase } from './seed';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED_PENDING_VERIFICATION',
  'CLOSED',
  'REJECTED',
  'REWORK_REQUIRED',
];

const ADMIN_ALLOWED_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  SUBMITTED: ['UNDER_REVIEW', 'ASSIGNED', 'REJECTED'],
  UNDER_REVIEW: ['ASSIGNED', 'REJECTED'],
  ASSIGNED: ['ASSIGNED', 'REJECTED'],
  IN_PROGRESS: ['ASSIGNED', 'REJECTED'],
  RESOLVED_PENDING_VERIFICATION: ['CLOSED', 'REWORK_REQUIRED'],
  REWORK_REQUIRED: ['ASSIGNED', 'REJECTED'],
  CLOSED: [],
  REJECTED: [],
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 6;

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
}

let cachedDb: SmartParkDB | null = null;
let initPromise: Promise<SmartParkDB> | null = null;

async function getDb(): Promise<SmartParkDB> {
  if (cachedDb) return cachedDb;
  if (!initPromise) {
    initPromise = (async () => {
      const existing = await readDbState();
      if (existing && existing.version === 1) {
        cachedDb = existing;
        return existing;
      }
      const seeded = await createSeedDatabase();
      cachedDb = seeded;
      await writeDbState(seeded);
      return seeded;
    })();
  }
  return initPromise;
}

async function saveDb(db: SmartParkDB): Promise<void> {
  cachedDb = db;
  await writeDbState(db);
}

export async function resetDemoDatabase(): Promise<void> {
  await clearDbState();
  cachedDb = null;
  initPromise = null;
  localStorage.removeItem(SESSION_KEY);
  await getDb();
}

function toSafeUser(u: StoredUser): User {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone,
    address: u.address,
    bio: u.bio,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    staffProfile: u.staffProfile ?? null,
  };
}

function getCurrentUser(db: SmartParkDB): StoredUser | null {
  let uid: string | null = null;
  try {
    uid = localStorage.getItem(SESSION_KEY);
  } catch {
    uid = null;
  }
  if (!uid) return null;
  const user = db.users.find((u) => u.id === uid && u.isActive);
  return user || null;
}

function requireUser(db: SmartParkDB): StoredUser {
  const user = getCurrentUser(db);
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in to continue.');
  return user;
}

function requireRoles(db: SmartParkDB, ...roles: StoredUser['role'][]): StoredUser {
  const user = requireUser(db);
  if (!roles.includes(user.role)) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to perform this action.');
  }
  return user;
}

function addNotification(
  db: SmartParkDB,
  input: { userId: string; complaintId?: string | null; trackingId?: string | null; type: string; title: string; message: string }
) {
  db.notifications.unshift({
    id: randomId(),
    userId: input.userId,
    complaintId: input.complaintId ?? null,
    trackingId: input.trackingId ?? null,
    type: input.type,
    title: input.title,
    message: input.message,
    isRead: false,
    readAt: null,
    createdAt: new Date().toISOString(),
  });
}

function notifyAdmins(
  db: SmartParkDB,
  input: { complaintId?: string | null; trackingId?: string | null; type: string; title: string; message: string }
) {
  db.users
    .filter((u) => u.role === 'ADMIN' && u.isActive)
    .forEach((a) => addNotification(db, { ...input, userId: a.id }));
}

function addLog(
  db: SmartParkDB,
  actor: StoredUser | null,
  action: string,
  entityType: string,
  entityId: string | null,
  details: string
) {
  db.activityLogs.unshift({
    id: randomId(),
    actorName: actor?.fullName || 'System',
    actorRole: actor?.role || null,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
}

function nextTrackingId(db: SmartParkDB): string {
  const year = new Date().getUTCFullYear();
  const next = (db.sequences[year] || 0) + 1;
  db.sequences[year] = next;
  return `SPM-${year}-${String(next).padStart(5, '0')}`;
}

async function fileToValidatedDataUrl(file: File): Promise<{
  url: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  originalName: string;
}> {
  if (file.size === 0) throw new ApiError(400, 'BAD_REQUEST', `Image "${file.name}" is empty.`);
  if (file.size > MAX_IMAGE_SIZE) {
    throw new ApiError(400, 'BAD_REQUEST', `Image "${file.name}" exceeds the 5 MB limit.`);
  }

  const ab = await file.arrayBuffer();
  const bytes = new Uint8Array(ab);

  const isPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp =
    bytes.length >= 12 &&
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF' &&
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === 'WEBP';

  if (!isPng && !isJpeg && !isWebp) {
    throw new ApiError(
      400,
      'BAD_REQUEST',
      `"${file.name}" is not a valid JPG, JPEG, PNG, or WEBP image.`
    );
  }

  const mimeType = isPng ? 'image/png' : isJpeg ? 'image/jpeg' : 'image/webp';
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new ApiError(500, 'READ_ERROR', `Failed to read "${file.name}".`));
    reader.readAsDataURL(file);
  });

  // Best-effort dimension detection
  const dims = await new Promise<{ width: number | null; height: number | null }>((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || null, height: img.naturalHeight || null });
    img.onerror = () => resolve({ width: null, height: null });
    img.src = dataUrl;
  });

  return {
    url: dataUrl,
    mimeType,
    sizeBytes: file.size,
    width: dims.width,
    height: dims.height,
    originalName: file.name.slice(0, 120) || 'photo.jpg',
  };
}

function formatComplaintSummary(db: SmartParkDB, c: SmartParkDB['complaints'][number], viewer: StoredUser) {
  const park = db.parks.find((p) => p.id === c.parkId);
  const cat = db.categories.find((x) => x.id === c.categoryId);
  const visitor = db.users.find((u) => u.id === c.visitorId);
  const staff = c.assignedStaffId ? db.users.find((u) => u.id === c.assignedStaffId) : null;
  const imgs = db.complaintImages.filter((i) => i.complaintId === c.id);
  const cover = imgs.find((i) => i.stage === 'ORIGINAL') || imgs[0];

  return {
    id: c.id,
    trackingId: c.trackingId,
    title: c.title,
    description: c.description,
    locationInPark: c.locationInPark,
    priority: c.priority,
    status: c.status,
    parkId: c.parkId,
    parkName: park?.name || 'Unknown Park',
    parkLocationLabel: park?.locationLabel || '',
    categoryId: c.categoryId,
    categoryName: cat?.name || 'Other Issues',
    categoryIcon: cat?.icon || null,
    visitorId: c.visitorId,
    visitorName: visitor?.fullName || 'Citizen',
    visitorEmail: viewer.role === 'ADMIN' ? visitor?.email : undefined,
    assignedStaffId: c.assignedStaffId,
    assignedStaffName: staff?.fullName || null,
    assignedStaffCode: staff?.staffProfile?.employeeCode || null,
    rejectionReason: c.rejectionReason,
    reworkReason: c.reworkReason,
    resolutionSummary: c.resolutionSummary,
    imageCount: imgs.length,
    coverImageUrl: cover?.url || null,
    submittedAt: c.submittedAt,
    assignedAt: c.assignedAt,
    startedAt: c.startedAt,
    resolvedAt: c.resolvedAt,
    closedAt: c.closedAt,
    updatedAt: c.updatedAt,
  };
}

function buildComplaintDetail(db: SmartParkDB, idOrTracking: string, viewer: StoredUser) {
  const c = db.complaints.find(
    (x) => x.id === idOrTracking || x.trackingId.toUpperCase() === idOrTracking.toUpperCase()
  );
  if (!c) throw new ApiError(404, 'NOT_FOUND', 'Complaint not found.');

  if (
    viewer.role !== 'ADMIN' &&
    !(viewer.role === 'VISITOR' && c.visitorId === viewer.id) &&
    !(viewer.role === 'STAFF' && c.assignedStaffId === viewer.id)
  ) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to view this complaint.');
  }

  const park = db.parks.find((p) => p.id === c.parkId)!;
  const cat = db.categories.find((x) => x.id === c.categoryId)!;
  const visitor = db.users.find((u) => u.id === c.visitorId)!;
  const staff = c.assignedStaffId ? db.users.find((u) => u.id === c.assignedStaffId) : null;
  const imgs = db.complaintImages.filter((i) => i.complaintId === c.id);
  const hideStaffContact = viewer.role === 'VISITOR';

  return {
    id: c.id,
    trackingId: c.trackingId,
    title: c.title,
    description: c.description,
    locationInPark: c.locationInPark,
    priority: c.priority,
    status: c.status,
    park: { id: park.id, name: park.name, address: park.address, locationLabel: park.locationLabel },
    category: { id: cat.id, name: cat.name, icon: cat.icon },
    visitor: {
      id: visitor.id,
      fullName: visitor.fullName,
      email: viewer.role === 'ADMIN' || viewer.id === visitor.id ? visitor.email : undefined,
      phone: viewer.role === 'ADMIN' || viewer.id === visitor.id ? visitor.phone : null,
    },
    assignedStaff: staff
      ? {
          id: staff.id,
          fullName: staff.fullName,
          employeeCode: staff.staffProfile?.employeeCode || null,
          department: staff.staffProfile?.department || null,
          specialization: staff.staffProfile?.specialization || null,
          email: hideStaffContact ? undefined : staff.email,
          phone: hideStaffContact ? null : staff.phone,
        }
      : null,
    rejectionReason: c.rejectionReason,
    reworkReason: c.reworkReason,
    resolutionSummary: c.resolutionSummary,
    submittedAt: c.submittedAt,
    assignedAt: c.assignedAt,
    startedAt: c.startedAt,
    resolvedAt: c.resolvedAt,
    closedAt: c.closedAt,
    updatedAt: c.updatedAt,
    images: {
      original: imgs.filter((i) => i.stage === 'ORIGINAL'),
      progress: imgs.filter((i) => i.stage === 'PROGRESS'),
      completion: imgs.filter((i) => i.stage === 'COMPLETION'),
    },
    history: db.history
      .filter((h) => h.complaintId === c.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    resolutions: db.resolutions
      .filter((r) => r.complaintId === c.id)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    assignments: db.assignments
      .filter((a) => a.complaintId === c.id)
      .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt)),
  };
}

function buildAnalytics(db: SmartParkDB): AdminAnalytics {
  const statusCounts: Record<ComplaintStatus, number> = {
    SUBMITTED: 0,
    UNDER_REVIEW: 0,
    ASSIGNED: 0,
    IN_PROGRESS: 0,
    RESOLVED_PENDING_VERIFICATION: 0,
    CLOSED: 0,
    REJECTED: 0,
    REWORK_REQUIRED: 0,
  };
  for (const c of db.complaints) statusCounts[c.status] += 1;

  const totalComplaints = db.complaints.length;
  const closed = db.complaints.filter((c) => c.status === 'CLOSED' && c.closedAt);
  const avgResolutionHours =
    closed.length > 0
      ? Math.round(
          (closed.reduce((acc, c) => acc + Math.max(0, new Date(c.closedAt!).getTime() - new Date(c.submittedAt).getTime()) / 36e5, 0) /
            closed.length) *
            10
        ) / 10
      : null;

  const now = new Date();
  const months: AdminAnalytics['monthlyTrends'] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    months.push({ key, label, submitted: 0, resolved: 0 });
  }
  const monthMap = new Map(months.map((m) => [m.key, m]));
  for (const c of db.complaints) {
    const sKey = c.submittedAt.slice(0, 7);
    if (monthMap.has(sKey)) monthMap.get(sKey)!.submitted += 1;
    const cKey = c.closedAt?.slice(0, 7);
    if (cKey && monthMap.has(cKey)) monthMap.get(cKey)!.resolved += 1;
  }

  return {
    totals: {
      totalComplaints,
      pendingComplaints: statusCounts.SUBMITTED + statusCounts.UNDER_REVIEW,
      assignedComplaints: statusCounts.ASSIGNED,
      inProgressComplaints: statusCounts.IN_PROGRESS + statusCounts.REWORK_REQUIRED,
      pendingVerification: statusCounts.RESOLVED_PENDING_VERIFICATION,
      resolvedComplaints: statusCounts.CLOSED,
      rejectedComplaints: statusCounts.REJECTED,
      totalParks: db.parks.length,
      totalStaff: db.users.filter((u) => u.role === 'STAFF' && u.isActive).length,
      totalVisitors: db.users.filter((u) => u.role === 'VISITOR').length,
      avgResolutionHours,
    },
    statusDistribution: COMPLAINT_STATUSES.map((status) => ({ status, count: statusCounts[status] })),
    categoryDistribution: db.categories
      .map((cat) => ({ name: cat.name, count: db.complaints.filter((c) => c.categoryId === cat.id).length }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    priorityDistribution: (['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as ComplaintPriority[]).map((priority) => ({
      priority,
      count: db.complaints.filter((c) => c.priority === priority).length,
    })),
    monthlyTrends: months,
    staffPerformance: db.users
      .filter((u) => u.role === 'STAFF')
      .map((u) => {
        const mine = db.complaints.filter((c) => c.assignedStaffId === u.id);
        return {
          id: u.id,
          fullName: u.fullName,
          employeeCode: u.staffProfile?.employeeCode || null,
          department: u.staffProfile?.department || null,
          assignedTotal: mine.length,
          completed: mine.filter((c) => c.status === 'CLOSED').length,
          inProgress: mine.filter((c) => c.status === 'ASSIGNED' || c.status === 'IN_PROGRESS').length,
          rework: mine.filter((c) => c.status === 'REWORK_REQUIRED').length,
          pendingVerification: mine.filter((c) => c.status === 'RESOLVED_PENDING_VERIFICATION').length,
        };
      }),
    parkDistribution: db.parks.map((p) => {
      const linked = db.complaints.filter((c) => c.parkId === p.id);
      return {
        name: p.name,
        total: linked.length,
        openCount: linked.filter((c) => c.status !== 'CLOSED' && c.status !== 'REJECTED').length,
      };
    }),
  };
}

function parseFormOrBody(body: unknown): { fields: Record<string, string>; files: File[] } {
  if (body instanceof FormData) {
    const fields: Record<string, string> = {};
    const files: File[] = [];
    body.forEach((value, key) => {
      if (value instanceof File) {
        files.push(value);
      } else {
        fields[key] = String(value);
      }
    });
    return { fields, files };
  }
  const fields: Record<string, string> = {};
  if (body && typeof body === 'object') {
    for (const [k, v] of Object.entries(body as Record<string, unknown>)) {
      if (v !== undefined && v !== null) fields[k] = String(v);
    }
  }
  return { fields, files: [] };
}

async function routeLocalApi(method: string, rawPath: string, body?: unknown): Promise<unknown> {
  const db = await getDb();
  const [pathname, queryStr = ''] = rawPath.split('?');
  const params = new URLSearchParams(queryStr);
  const segs = pathname.split('/').filter(Boolean); // ['api', ...]
  const payload = body && !(body instanceof FormData) ? (body as Record<string, unknown>) : {};

  // ---- AUTH ----
  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = requireUser(db);
    return { user: toSafeUser(user) };
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const email = String(payload.email || '').trim().toLowerCase();
    const password = String(payload.password || '');
    const user = db.users.find((u) => u.email === email);
    if (!user || !(await verifyPasswordLocal(password, user.passwordHash))) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Invalid email address or password.');
    }
    if (!user.isActive) {
      throw new ApiError(403, 'FORBIDDEN', 'Your account has been deactivated.');
    }
    localStorage.setItem(SESSION_KEY, user.id);
    addLog(db, user, 'LOGIN', 'USER', user.id, 'Signed in (local browser session)');
    await saveDb(db);
    return { user: toSafeUser(user) };
  }

  if (pathname === '/api/auth/register' && method === 'POST') {
    const email = String(payload.email || '').trim().toLowerCase();
    const fullName = String(payload.fullName || '').trim();
    const password = String(payload.password || '');
    if (fullName.length < 2) throw new ApiError(400, 'BAD_REQUEST', 'Full name must be at least 2 characters.');
    if (!email.includes('@')) throw new ApiError(400, 'BAD_REQUEST', 'Valid email is required.');
    if (password.length < 8) throw new ApiError(400, 'BAD_REQUEST', 'Password must be at least 8 characters.');
    if (db.users.some((u) => u.email === email)) {
      throw new ApiError(409, 'CONFLICT', 'An account with this email already exists.');
    }
    const now = new Date().toISOString();
    const newUser: StoredUser = {
      id: randomId(),
      email,
      passwordHash: await hashPasswordLocal(password),
      fullName,
      phone: String(payload.phone || '').trim() || null,
      address: String(payload.address || '').trim() || null,
      bio: null,
      role: 'VISITOR',
      isActive: true,
      createdAt: now,
      updatedAt: now,
      staffProfile: null,
    };
    db.users.push(newUser);
    localStorage.setItem(SESSION_KEY, newUser.id);
    addLog(db, newUser, 'REGISTER', 'USER', newUser.id, `Visitor registered: ${email}`);
    await saveDb(db);
    return { user: toSafeUser(newUser) };
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    localStorage.removeItem(SESSION_KEY);
    return { success: true };
  }

  if (pathname === '/api/auth/profile' && method === 'PATCH') {
    const user = requireUser(db);
    user.fullName = String(payload.fullName || user.fullName).trim();
    user.phone = String(payload.phone || '').trim() || null;
    user.address = String(payload.address || '').trim() || null;
    user.bio = String(payload.bio || '').trim() || null;
    user.updatedAt = new Date().toISOString();
    await saveDb(db);
    return { user: toSafeUser(user) };
  }

  if (pathname === '/api/auth/change-password' && method === 'POST') {
    const user = requireUser(db);
    const current = String(payload.currentPassword || '');
    const nextPwd = String(payload.newPassword || '');
    if (!(await verifyPasswordLocal(current, user.passwordHash))) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Current password is incorrect.');
    }
    if (nextPwd.length < 8) throw new ApiError(400, 'BAD_REQUEST', 'New password must be at least 8 characters.');
    user.passwordHash = await hashPasswordLocal(nextPwd);
    user.updatedAt = new Date().toISOString();
    await saveDb(db);
    return { success: true };
  }

  // ---- PARKS ----
  if (pathname === '/api/parks' && method === 'GET') {
    const viewer = getCurrentUser(db);
    const includeInactive = viewer?.role === 'ADMIN' && params.get('includeInactive') === 'true';
    const search = (params.get('search') || '').trim().toLowerCase();
    const parks = db.parks
      .filter((p) => (includeInactive ? true : p.isActive))
      .filter((p) =>
        search
          ? `${p.name} ${p.locationLabel} ${p.address} ${p.facilities || ''}`.toLowerCase().includes(search)
          : true
      )
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => {
        const imgs = db.parkImages.filter((i) => i.parkId === p.id);
        const linked = db.complaints.filter((c) => c.parkId === p.id);
        return {
          ...p,
          images: imgs,
          coverImageUrl: imgs[0]?.url || null,
          totalComplaints: linked.length,
          openComplaints: linked.filter((c) => c.status !== 'CLOSED' && c.status !== 'REJECTED').length,
        };
      });
    return { parks };
  }

  if (segs[1] === 'parks' && segs.length === 3 && method === 'GET') {
    const key = decodeURIComponent(segs[2]);
    const p = db.parks.find((x) => x.id === key || x.slug === key);
    if (!p) throw new ApiError(404, 'NOT_FOUND', 'Park not found.');
    const imgs = db.parkImages.filter((i) => i.parkId === p.id);
    const linked = db.complaints
      .filter((c) => c.parkId === p.id)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    return {
      park: {
        ...p,
        images: imgs,
        stats: {
          totalComplaints: linked.length,
          openComplaints: linked.filter((c) => c.status !== 'CLOSED' && c.status !== 'REJECTED').length,
          resolvedComplaints: linked.filter((c) => c.status === 'CLOSED').length,
        },
        maintenanceHistory: linked.slice(0, 20).map((c) => ({
          id: c.id,
          trackingId: c.trackingId,
          title: c.title,
          categoryName: db.categories.find((cat) => cat.id === c.categoryId)?.name || 'Other',
          locationInPark: c.locationInPark,
          priority: c.priority,
          status: c.status,
          submittedAt: c.submittedAt,
          closedAt: c.closedAt,
        })),
      },
    };
  }

  if (pathname === '/api/parks' && method === 'POST') {
    const admin = requireRoles(db, 'ADMIN');
    const name = String(payload.name || '').trim();
    const now = new Date().toISOString();
    const newPark = {
      id: randomId(),
      name,
      slug: slugify(name),
      description: String(payload.description || '').trim(),
      address: String(payload.address || '').trim(),
      locationLabel: String(payload.locationLabel || '').trim(),
      areaAcres: payload.areaAcres ? Number(payload.areaAcres) : null,
      openingHours: String(payload.openingHours || '').trim() || null,
      facilities: String(payload.facilities || '').trim() || null,
      latitude: null,
      longitude: null,
      isActive: payload.isActive !== false,
      createdAt: now,
      updatedAt: now,
    };
    db.parks.push(newPark);
    addLog(db, admin, 'CREATE_PARK', 'PARK', newPark.id, name);
    await saveDb(db);
    return { id: newPark.id, slug: newPark.slug, name };
  }

  if (segs[1] === 'parks' && segs.length === 3 && method === 'PATCH') {
    const admin = requireRoles(db, 'ADMIN');
    const p = db.parks.find((x) => x.id === segs[2]);
    if (!p) throw new ApiError(404, 'NOT_FOUND', 'Park not found.');
    if (payload.name !== undefined) {
      p.name = String(payload.name).trim();
      p.slug = slugify(p.name);
    }
    if (payload.description !== undefined) p.description = String(payload.description).trim();
    if (payload.address !== undefined) p.address = String(payload.address).trim();
    if (payload.locationLabel !== undefined) p.locationLabel = String(payload.locationLabel).trim();
    if (payload.areaAcres !== undefined) p.areaAcres = payload.areaAcres ? Number(payload.areaAcres) : null;
    if (payload.openingHours !== undefined) p.openingHours = String(payload.openingHours || '').trim() || null;
    if (payload.facilities !== undefined) p.facilities = String(payload.facilities || '').trim() || null;
    if (payload.isActive !== undefined) p.isActive = Boolean(payload.isActive);
    p.updatedAt = new Date().toISOString();
    addLog(db, admin, 'UPDATE_PARK', 'PARK', p.id, p.name);
    await saveDb(db);
    return { success: true };
  }

  if (segs[1] === 'parks' && segs.length === 3 && method === 'DELETE') {
    const admin = requireRoles(db, 'ADMIN');
    const idx = db.parks.findIndex((x) => x.id === segs[2]);
    if (idx === -1) throw new ApiError(404, 'NOT_FOUND', 'Park not found.');
    if (db.complaints.some((c) => c.parkId === segs[2])) {
      throw new ApiError(400, 'BAD_REQUEST', 'Cannot delete park with linked complaints. Mark it inactive instead.');
    }
    const [removed] = db.parks.splice(idx, 1);
    db.parkImages = db.parkImages.filter((i) => i.parkId !== removed.id);
    addLog(db, admin, 'DELETE_PARK', 'PARK', removed.id, removed.name);
    await saveDb(db);
    return { success: true };
  }

  if (segs[1] === 'parks' && segs[3] === 'images' && segs.length === 4 && method === 'POST') {
    requireRoles(db, 'ADMIN');
    const p = db.parks.find((x) => x.id === segs[2]);
    if (!p) throw new ApiError(404, 'NOT_FOUND', 'Park not found.');
    const { files } = parseFormOrBody(body);
    const inserted = [];
    for (const file of files.slice(0, MAX_IMAGES)) {
      const img = await fileToValidatedDataUrl(file);
      const rec = {
        id: randomId(),
        parkId: p.id,
        url: img.url,
        originalName: img.originalName,
        caption: null,
        storageProvider: 'indexeddb',
        createdAt: new Date().toISOString(),
      };
      db.parkImages.push(rec);
      inserted.push(rec);
    }
    await saveDb(db);
    return { images: inserted };
  }

  if (segs[1] === 'parks' && segs[3] === 'images' && segs.length === 5 && method === 'DELETE') {
    requireRoles(db, 'ADMIN');
    db.parkImages = db.parkImages.filter((i) => !(i.parkId === segs[2] && i.id === segs[4]));
    await saveDb(db);
    return { success: true };
  }

  // ---- CATEGORIES ----
  if (pathname === '/api/categories' && method === 'GET') {
    const includeInactive = params.get('includeInactive') === 'true';
    const categories = db.categories
      .filter((c) => (includeInactive ? true : c.isActive))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map((c) => ({ ...c, complaintCount: db.complaints.filter((x) => x.categoryId === c.id).length }));
    return { categories };
  }

  if (pathname === '/api/categories' && method === 'POST') {
    requireRoles(db, 'ADMIN');
    const name = String(payload.name || '').trim();
    const cat = {
      id: randomId(),
      name,
      slug: slugify(name),
      description: String(payload.description || '').trim() || null,
      icon: String(payload.icon || 'AlertCircle'),
      sortOrder: Number(payload.sortOrder ?? 99),
      isActive: payload.isActive !== false,
    };
    db.categories.push(cat);
    await saveDb(db);
    return { id: cat.id };
  }

  if (segs[1] === 'categories' && segs.length === 3 && method === 'PATCH') {
    requireRoles(db, 'ADMIN');
    const cat = db.categories.find((c) => c.id === segs[2]);
    if (!cat) throw new ApiError(404, 'NOT_FOUND', 'Category not found.');
    if (payload.name !== undefined) {
      cat.name = String(payload.name).trim();
      cat.slug = slugify(cat.name);
    }
    if (payload.description !== undefined) cat.description = String(payload.description || '').trim() || null;
    if (payload.sortOrder !== undefined) cat.sortOrder = Number(payload.sortOrder);
    if (payload.isActive !== undefined) cat.isActive = Boolean(payload.isActive);
    await saveDb(db);
    return { success: true };
  }

  if (segs[1] === 'categories' && segs.length === 3 && method === 'DELETE') {
    requireRoles(db, 'ADMIN');
    if (db.complaints.some((c) => c.categoryId === segs[2])) {
      throw new ApiError(400, 'BAD_REQUEST', 'Cannot delete category linked to complaints. Deactivate it instead.');
    }
    db.categories = db.categories.filter((c) => c.id !== segs[2]);
    await saveDb(db);
    return { success: true };
  }

  // ---- COMPLAINTS: PUBLIC TRACKING ----
  if (segs[1] === 'complaints' && segs[2] === 'track' && segs.length === 4 && method === 'GET') {
    const tid = decodeURIComponent(segs[3]).trim().toUpperCase();
    const c = db.complaints.find((x) => x.trackingId.toUpperCase() === tid);
    if (!c) throw new ApiError(404, 'NOT_FOUND', `No complaint found with tracking ID ${tid}.`);
    const park = db.parks.find((p) => p.id === c.parkId);
    const cat = db.categories.find((x) => x.id === c.categoryId);
    const viewer = getCurrentUser(db);
    const canViewFull = Boolean(
      viewer && (viewer.role === 'ADMIN' || viewer.id === c.visitorId || viewer.id === c.assignedStaffId)
    );
    return {
      complaint: {
        id: c.id,
        trackingId: c.trackingId,
        title: c.title,
        parkName: park?.name || '',
        parkLocationLabel: park?.locationLabel || '',
        categoryName: cat?.name || '',
        locationInPark: c.locationInPark,
        priority: c.priority,
        status: c.status,
        rejectionReason: c.status === 'REJECTED' ? c.rejectionReason : null,
        submittedAt: c.submittedAt,
        updatedAt: c.updatedAt,
        canViewFull,
        history: db.history
          .filter((h) => h.complaintId === c.id && h.isPublic)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          .map((h) => ({
            id: h.id,
            fromStatus: h.fromStatus,
            toStatus: h.toStatus,
            eventType: h.eventType,
            actorRole: h.actorRole,
            actorName: h.actorRole === 'ADMIN' ? 'Administrator' : h.actorRole === 'STAFF' ? 'Maintenance Crew' : 'Citizen',
            note: h.note,
            createdAt: h.createdAt,
          })),
      },
    };
  }

  if (pathname === '/api/complaints/visitor-summary' && method === 'GET') {
    const user = requireRoles(db, 'VISITOR');
    const mine = db.complaints.filter((c) => c.visitorId === user.id);
    const count = (statuses: ComplaintStatus[]) => mine.filter((c) => statuses.includes(c.status)).length;
    return {
      summary: {
        total: mine.length,
        pending: count(['SUBMITTED', 'UNDER_REVIEW']),
        inProgress: count(['ASSIGNED', 'IN_PROGRESS', 'REWORK_REQUIRED', 'RESOLVED_PENDING_VERIFICATION']),
        resolved: count(['CLOSED']),
        rejected: count(['REJECTED']),
      },
    };
  }

  if (pathname === '/api/complaints' && method === 'GET') {
    const viewer = requireUser(db);
    const search = (params.get('search') || '').trim().toLowerCase();
    const parkId = params.get('parkId') || '';
    const categoryId = params.get('categoryId') || '';
    const status = params.get('status') || '';
    const priority = params.get('priority') || '';
    const staffId = params.get('staffId') || '';
    const dateFrom = params.get('dateFrom') || '';
    const dateTo = params.get('dateTo') || '';
    const limit = Math.min(200, Math.max(1, Number.parseInt(params.get('limit') || '50', 10) || 50));

    let items = db.complaints.slice();
    if (viewer.role === 'VISITOR') items = items.filter((c) => c.visitorId === viewer.id);
    else if (viewer.role === 'STAFF') items = items.filter((c) => c.assignedStaffId === viewer.id);
    else if (staffId) {
      items = staffId === 'UNASSIGNED' ? items.filter((c) => !c.assignedStaffId) : items.filter((c) => c.assignedStaffId === staffId);
    }

    if (parkId) items = items.filter((c) => c.parkId === parkId);
    if (categoryId) items = items.filter((c) => c.categoryId === categoryId);
    if (priority) items = items.filter((c) => c.priority === priority);
    if (status === 'OPEN') items = items.filter((c) => c.status !== 'CLOSED' && c.status !== 'REJECTED');
    else if (status === 'PENDING') items = items.filter((c) => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW');
    else if (status) items = items.filter((c) => c.status === status);
    if (dateFrom) items = items.filter((c) => c.submittedAt >= `${dateFrom}T00:00:00.000Z`);
    if (dateTo) items = items.filter((c) => c.submittedAt <= `${dateTo}T23:59:59.999Z`);
    if (search) {
      items = items.filter((c) => {
        const parkName = db.parks.find((p) => p.id === c.parkId)?.name || '';
        return `${c.trackingId} ${c.title} ${c.description} ${c.locationInPark} ${parkName}`.toLowerCase().includes(search);
      });
    }

    items.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    const total = items.length;
    return {
      complaints: items.slice(0, limit).map((c) => formatComplaintSummary(db, c, viewer)),
      pagination: { page: 1, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  if (pathname === '/api/complaints' && method === 'POST') {
    const user = requireRoles(db, 'VISITOR', 'ADMIN');
    const { fields, files } = parseFormOrBody(body);
    const park = db.parks.find((p) => p.id === fields.parkId && p.isActive);
    const cat = db.categories.find((c) => c.id === fields.categoryId && c.isActive);
    if (!park) throw new ApiError(400, 'BAD_REQUEST', 'Please select a valid park.');
    if (!cat) throw new ApiError(400, 'BAD_REQUEST', 'Please select a valid category.');
    if ((fields.title || '').trim().length < 5) throw new ApiError(400, 'BAD_REQUEST', 'Title must be at least 5 characters.');
    if ((fields.description || '').trim().length < 15) throw new ApiError(400, 'BAD_REQUEST', 'Description must be at least 15 characters.');
    if ((fields.locationInPark || '').trim().length < 3) throw new ApiError(400, 'BAD_REQUEST', 'Location inside park is required.');

    const validatedImages: StoredComplaintImage[] = [];
    const now = new Date().toISOString();
    const id = randomId();
    for (const file of files.slice(0, MAX_IMAGES)) {
      const info = await fileToValidatedDataUrl(file);
      validatedImages.push({
        id: randomId(),
        complaintId: id,
        stage: 'ORIGINAL',
        ...info,
        caption: null,
        storageProvider: 'indexeddb',
        createdAt: now,
      });
    }

    const trackingId = nextTrackingId(db);
    db.complaints.unshift({
      id,
      trackingId,
      visitorId: user.id,
      parkId: park.id,
      categoryId: cat.id,
      assignedStaffId: null,
      title: fields.title.trim(),
      description: fields.description.trim(),
      locationInPark: fields.locationInPark.trim(),
      priority: (fields.priority as ComplaintPriority) || 'MEDIUM',
      status: 'SUBMITTED',
      rejectionReason: null,
      reworkReason: null,
      resolutionSummary: null,
      submittedAt: now,
      assignedAt: null,
      startedAt: null,
      resolvedAt: null,
      closedAt: null,
      updatedAt: now,
    });
    db.complaintImages.push(...validatedImages);
    db.history.push({
      id: randomId(),
      complaintId: id,
      actorId: user.id,
      actorRole: user.role,
      actorName: user.fullName,
      fromStatus: null,
      toStatus: 'SUBMITTED',
      eventType: 'COMPLAINT_SUBMITTED',
      note: `Complaint submitted for ${park.name} (${cat.name}).`,
      isPublic: true,
      createdAt: now,
    });
    addNotification(db, {
      userId: user.id,
      complaintId: id,
      trackingId,
      type: 'COMPLAINT_SUBMITTED',
      title: 'Complaint Submitted Successfully',
      message: `Your complaint "${fields.title.trim()}" has been registered as ${trackingId}.`,
    });
    notifyAdmins(db, {
      complaintId: id,
      trackingId,
      type: 'NEW_COMPLAINT',
      title: 'New Park Complaint Received',
      message: `${trackingId}: "${fields.title.trim()}" reported at ${park.name}.`,
    });
    addLog(db, user, 'CREATE_COMPLAINT', 'COMPLAINT', id, `${trackingId} - ${fields.title.trim()}`);
    await saveDb(db);
    return { complaint: buildComplaintDetail(db, id, user), trackingId };
  }

  if (segs[1] === 'complaints' && segs.length === 3 && method === 'GET') {
    const viewer = requireUser(db);
    return { complaint: buildComplaintDetail(db, decodeURIComponent(segs[2]), viewer) };
  }

  // Complaint workflow mutations
  if (segs[1] === 'complaints' && segs.length === 4) {
    const complaintId = decodeURIComponent(segs[2]);
    const action = segs[3];
    const c = db.complaints.find((x) => x.id === complaintId);
    if (!c) throw new ApiError(404, 'NOT_FOUND', 'Complaint not found.');
    const now = new Date().toISOString();

    if (action === 'assign' && method === 'POST') {
      const admin = requireRoles(db, 'ADMIN');
      if (!ADMIN_ALLOWED_TRANSITIONS[c.status].includes('ASSIGNED')) {
        throw new ApiError(400, 'BAD_REQUEST', `Cannot assign complaint with status ${c.status}.`);
      }
      const staff = db.users.find((u) => u.id === String(payload.staffId) && u.role === 'STAFF' && u.isActive);
      if (!staff) throw new ApiError(400, 'BAD_REQUEST', 'Select a valid active staff member.');
      const fromStatus = c.status;
      db.assignments.filter((a) => a.complaintId === c.id && a.isCurrent).forEach((a) => {
        a.isCurrent = false;
        a.status = 'REASSIGNED';
      });
      db.assignments.push({
        id: randomId(),
        complaintId: c.id,
        staffId: staff.id,
        staffName: staff.fullName,
        staffCode: staff.staffProfile?.employeeCode || null,
        assignedByName: admin.fullName,
        notes: String(payload.notes || '').trim() || null,
        status: 'ACTIVE',
        assignedAt: now,
        acceptedAt: null,
        completedAt: null,
        isCurrent: true,
      });
      c.assignedStaffId = staff.id;
      c.status = 'ASSIGNED';
      if (payload.priority) c.priority = payload.priority as ComplaintPriority;
      c.assignedAt = now;
      c.updatedAt = now;
      db.history.push({
        id: randomId(),
        complaintId: c.id,
        actorId: admin.id,
        actorRole: admin.role,
        actorName: admin.fullName,
        fromStatus,
        toStatus: 'ASSIGNED',
        eventType: 'STAFF_ASSIGNED',
        note: payload.notes ? `Assigned to ${staff.fullName}. Note: ${String(payload.notes)}` : `Assigned to ${staff.fullName}.`,
        isPublic: true,
        createdAt: now,
      });
      addNotification(db, { userId: c.visitorId, complaintId: c.id, trackingId: c.trackingId, type: 'COMPLAINT_ASSIGNED', title: 'Complaint Assigned', message: `${c.trackingId} has been assigned to maintenance staff.` });
      addNotification(db, { userId: staff.id, complaintId: c.id, trackingId: c.trackingId, type: 'TASK_ASSIGNED', title: 'New Task Assigned', message: `${c.trackingId} ("${c.title}") has been assigned to you.` });
      addLog(db, admin, 'ASSIGN_COMPLAINT', 'COMPLAINT', c.id, `${c.trackingId} -> ${staff.fullName}`);
      await saveDb(db);
      return { complaint: buildComplaintDetail(db, c.id, admin) };
    }

    if (action === 'review' && method === 'POST') {
      const admin = requireRoles(db, 'ADMIN');
      const next = String(payload.action) as 'UNDER_REVIEW' | 'REJECTED';
      const note = String(payload.note || '').trim();
      if (!ADMIN_ALLOWED_TRANSITIONS[c.status].includes(next)) {
        throw new ApiError(400, 'BAD_REQUEST', `Cannot move from ${c.status} to ${next}.`);
      }
      if (next === 'REJECTED' && note.length < 5) {
        throw new ApiError(400, 'BAD_REQUEST', 'Rejection reason (at least 5 characters) is required.');
      }
      const fromStatus = c.status;
      c.status = next;
      if (next === 'REJECTED') c.rejectionReason = note;
      c.updatedAt = now;
      db.history.push({
        id: randomId(),
        complaintId: c.id,
        actorId: admin.id,
        actorRole: admin.role,
        actorName: admin.fullName,
        fromStatus,
        toStatus: next,
        eventType: next === 'REJECTED' ? 'COMPLAINT_REJECTED' : 'COMPLAINT_REVIEWED',
        note: note || 'Complaint is now under review.',
        isPublic: true,
        createdAt: now,
      });
      addNotification(db, { userId: c.visitorId, complaintId: c.id, trackingId: c.trackingId, type: next === 'REJECTED' ? 'COMPLAINT_REJECTED' : 'COMPLAINT_REVIEWED', title: next === 'REJECTED' ? 'Complaint Rejected' : 'Complaint Under Review', message: `${c.trackingId}: ${note || 'Now under review.'}` });
      addLog(db, admin, next === 'REJECTED' ? 'REJECT_COMPLAINT' : 'REVIEW_COMPLAINT', 'COMPLAINT', c.id, `${c.trackingId}: ${note}`);
      await saveDb(db);
      return { complaint: buildComplaintDetail(db, c.id, admin) };
    }

    if (action === 'priority' && method === 'PATCH') {
      const admin = requireRoles(db, 'ADMIN');
      const prev = c.priority;
      c.priority = String(payload.priority) as ComplaintPriority;
      c.updatedAt = now;
      db.history.push({
        id: randomId(),
        complaintId: c.id,
        actorId: admin.id,
        actorRole: admin.role,
        actorName: admin.fullName,
        fromStatus: c.status,
        toStatus: c.status,
        eventType: 'PRIORITY_CHANGED',
        note: `Priority changed from ${prev} to ${c.priority}.`,
        isPublic: true,
        createdAt: now,
      });
      if (c.assignedStaffId) {
        addNotification(db, { userId: c.assignedStaffId, complaintId: c.id, trackingId: c.trackingId, type: 'PRIORITY_CHANGED', title: 'Task Priority Changed', message: `${c.trackingId} is now ${c.priority} priority.` });
      }
      await saveDb(db);
      return { complaint: buildComplaintDetail(db, c.id, admin) };
    }

    if (action === 'verify' && method === 'POST') {
      const admin = requireRoles(db, 'ADMIN');
      if (c.status !== 'RESOLVED_PENDING_VERIFICATION') {
        throw new ApiError(400, 'BAD_REQUEST', 'Only complaints awaiting verification can be verified.');
      }
      const decision = String(payload.decision);
      const note = String(payload.note || '').trim();
      const latestRes = db.resolutions
        .filter((r) => r.complaintId === c.id)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];

      if (decision === 'APPROVE') {
        c.status = 'CLOSED';
        c.closedAt = now;
        c.reworkReason = null;
        c.updatedAt = now;
        if (latestRes) {
          latestRes.verificationStatus = 'APPROVED';
          latestRes.verifiedByName = admin.fullName;
          latestRes.verificationNote = note || 'Work verified and approved.';
          latestRes.verifiedAt = now;
        }
        db.assignments.filter((a) => a.complaintId === c.id && a.isCurrent).forEach((a) => {
          a.status = 'COMPLETED';
          a.completedAt = now;
        });
        db.history.push({ id: randomId(), complaintId: c.id, actorId: admin.id, actorRole: admin.role, actorName: admin.fullName, fromStatus: 'RESOLVED_PENDING_VERIFICATION', toStatus: 'CLOSED', eventType: 'RESOLUTION_APPROVED', note: note || 'Verified and closed.', isPublic: true, createdAt: now });
        addNotification(db, { userId: c.visitorId, complaintId: c.id, trackingId: c.trackingId, type: 'COMPLAINT_RESOLVED', title: 'Complaint Resolved & Closed', message: `Your complaint ${c.trackingId} has been verified and closed.` });
        if (c.assignedStaffId) addNotification(db, { userId: c.assignedStaffId, complaintId: c.id, trackingId: c.trackingId, type: 'WORK_APPROVED', title: 'Work Approved', message: `Your resolution for ${c.trackingId} was approved.` });
        addLog(db, admin, 'APPROVE_RESOLUTION', 'COMPLAINT', c.id, `${c.trackingId} closed`);
      } else {
        if (note.length < 5) throw new ApiError(400, 'BAD_REQUEST', 'Please provide rework instructions (min 5 characters).');
        c.status = 'REWORK_REQUIRED';
        c.reworkReason = note;
        c.updatedAt = now;
        if (latestRes) {
          latestRes.verificationStatus = 'REWORK_REQUIRED';
          latestRes.verifiedByName = admin.fullName;
          latestRes.verificationNote = note;
          latestRes.verifiedAt = now;
        }
        db.history.push({ id: randomId(), complaintId: c.id, actorId: admin.id, actorRole: admin.role, actorName: admin.fullName, fromStatus: 'RESOLVED_PENDING_VERIFICATION', toStatus: 'REWORK_REQUIRED', eventType: 'REWORK_REQUESTED', note: `Rework requested: ${note}`, isPublic: true, createdAt: now });
        if (c.assignedStaffId) addNotification(db, { userId: c.assignedStaffId, complaintId: c.id, trackingId: c.trackingId, type: 'REWORK_REQUESTED', title: 'Rework Requested', message: `${c.trackingId}: ${note}` });
        addLog(db, admin, 'REQUEST_REWORK', 'COMPLAINT', c.id, `${c.trackingId}: ${note}`);
      }
      await saveDb(db);
      return { complaint: buildComplaintDetail(db, c.id, admin) };
    }

    if (action === 'accept' && method === 'POST') {
      const staff = requireRoles(db, 'STAFF');
      if (c.assignedStaffId !== staff.id) throw new ApiError(403, 'FORBIDDEN', 'This task is not assigned to you.');
      const fromStatus = c.status;
      c.status = 'IN_PROGRESS';
      c.startedAt = c.startedAt || now;
      c.updatedAt = now;
      db.assignments.filter((a) => a.complaintId === c.id && a.isCurrent).forEach((a) => {
        a.status = 'ACCEPTED';
        a.acceptedAt = a.acceptedAt || now;
      });
      db.history.push({ id: randomId(), complaintId: c.id, actorId: staff.id, actorRole: staff.role, actorName: staff.fullName, fromStatus, toStatus: 'IN_PROGRESS', eventType: 'WORK_STARTED', note: fromStatus === 'REWORK_REQUIRED' ? 'Rework started by maintenance staff.' : 'Task accepted and maintenance work started.', isPublic: true, createdAt: now });
      addNotification(db, { userId: c.visitorId, complaintId: c.id, trackingId: c.trackingId, type: 'MAINTENANCE_STARTED', title: 'Maintenance Started', message: `Work has begun on ${c.trackingId}.` });
      await saveDb(db);
      return { complaint: buildComplaintDetail(db, c.id, staff) };
    }

    if (action === 'progress' && method === 'POST') {
      const staff = requireRoles(db, 'STAFF');
      if (c.assignedStaffId !== staff.id) throw new ApiError(403, 'FORBIDDEN', 'This task is not assigned to you.');
      const { fields, files } = parseFormOrBody(body);
      const note = (fields.note || '').trim();
      if (note.length < 5) throw new ApiError(400, 'BAD_REQUEST', 'Progress note must be at least 5 characters.');
      const fromStatus = c.status;
      c.status = 'IN_PROGRESS';
      c.startedAt = c.startedAt || now;
      c.updatedAt = now;
      for (const file of files.slice(0, MAX_IMAGES)) {
        const info = await fileToValidatedDataUrl(file);
        db.complaintImages.push({ id: randomId(), complaintId: c.id, stage: 'PROGRESS', ...info, caption: note.slice(0, 120), storageProvider: 'indexeddb', createdAt: now });
      }
      db.history.push({ id: randomId(), complaintId: c.id, actorId: staff.id, actorRole: staff.role, actorName: staff.fullName, fromStatus, toStatus: 'IN_PROGRESS', eventType: 'PROGRESS_UPDATE', note, isPublic: true, createdAt: now });
      await saveDb(db);
      return { complaint: buildComplaintDetail(db, c.id, staff) };
    }

    if (action === 'resolve' && method === 'POST') {
      const staff = requireRoles(db, 'STAFF');
      if (c.assignedStaffId !== staff.id) throw new ApiError(403, 'FORBIDDEN', 'This task is not assigned to you.');
      const { fields, files } = parseFormOrBody(body);
      const summary = (fields.summary || '').trim();
      if (summary.length < 10) throw new ApiError(400, 'BAD_REQUEST', 'Completion summary must be at least 10 characters.');
      const fromStatus = c.status;
      c.status = 'RESOLVED_PENDING_VERIFICATION';
      c.resolutionSummary = summary;
      c.startedAt = c.startedAt || now;
      c.resolvedAt = now;
      c.updatedAt = now;
      for (const file of files.slice(0, MAX_IMAGES)) {
        const info = await fileToValidatedDataUrl(file);
        db.complaintImages.push({ id: randomId(), complaintId: c.id, stage: 'COMPLETION', ...info, caption: summary.slice(0, 120), storageProvider: 'indexeddb', createdAt: now });
      }
      db.resolutions.push({
        id: randomId(),
        complaintId: c.id,
        submittedByName: staff.fullName,
        summary,
        materialsUsed: (fields.materialsUsed || '').trim() || null,
        workHours: fields.workHours ? Number.parseFloat(fields.workHours) : null,
        verificationStatus: 'PENDING',
        verifiedByName: null,
        verificationNote: null,
        submittedAt: now,
        verifiedAt: null,
      });
      db.history.push({ id: randomId(), complaintId: c.id, actorId: staff.id, actorRole: staff.role, actorName: staff.fullName, fromStatus, toStatus: 'RESOLVED_PENDING_VERIFICATION', eventType: 'RESOLUTION_SUBMITTED', note: summary, isPublic: true, createdAt: now });
      notifyAdmins(db, { complaintId: c.id, trackingId: c.trackingId, type: 'VERIFICATION_REQUIRED', title: 'Resolution Pending Verification', message: `${staff.fullName} submitted completion proof for ${c.trackingId}.` });
      addLog(db, staff, 'SUBMIT_RESOLUTION', 'COMPLAINT', c.id, `${c.trackingId} -> RESOLVED_PENDING_VERIFICATION`);
      await saveDb(db);
      return { complaint: buildComplaintDetail(db, c.id, staff) };
    }
  }

  // ---- STAFF SUMMARY ----
  if (pathname === '/api/staff/summary' && method === 'GET') {
    const staff = requireRoles(db, 'STAFF');
    const mine = db.complaints.filter((c) => c.assignedStaffId === staff.id);
    return {
      summary: {
        totalAssigned: mine.length,
        pendingAcceptance: mine.filter((c) => c.status === 'ASSIGNED').length,
        inProgress: mine.filter((c) => c.status === 'IN_PROGRESS').length,
        pendingVerification: mine.filter((c) => c.status === 'RESOLVED_PENDING_VERIFICATION').length,
        completed: mine.filter((c) => c.status === 'CLOSED').length,
        reworkRequired: mine.filter((c) => c.status === 'REWORK_REQUIRED').length,
      },
    };
  }

  // ---- NOTIFICATIONS ----
  if (pathname === '/api/notifications' && method === 'GET') {
    const user = requireUser(db);
    const unreadOnly = params.get('unreadOnly') === 'true';
    const allMine = db.notifications
      .filter((n) => n.userId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      notifications: unreadOnly ? allMine.filter((n) => !n.isRead) : allMine,
      unreadCount: allMine.filter((n) => !n.isRead).length,
    };
  }

  if (pathname === '/api/notifications/unread-count' && method === 'GET') {
    const user = requireUser(db);
    return { unreadCount: db.notifications.filter((n) => n.userId === user.id && !n.isRead).length };
  }

  if (segs[1] === 'notifications' && segs[3] === 'read' && method === 'PATCH') {
    const user = requireUser(db);
    const n = db.notifications.find((x) => x.id === segs[2] && x.userId === user.id);
    if (n) {
      n.isRead = true;
      n.readAt = new Date().toISOString();
      await saveDb(db);
    }
    return { success: true };
  }

  if (pathname === '/api/notifications/read-all' && method === 'POST') {
    const user = requireUser(db);
    const now = new Date().toISOString();
    db.notifications.filter((n) => n.userId === user.id && !n.isRead).forEach((n) => {
      n.isRead = true;
      n.readAt = now;
    });
    await saveDb(db);
    return { success: true };
  }

  // ---- ADMIN ----
  if (pathname === '/api/admin/analytics' && method === 'GET') {
    requireRoles(db, 'ADMIN');
    return {
      analytics: buildAnalytics(db),
      system: {
        database: 'IndexedDB (Local Browser)',
        storage: {
          provider: 'IndexedDB (Offline Persistent)',
          persistentCloud: true,
          maxImageSizeMb: 5,
          maxImagesPerUpload: 6,
        },
      },
    };
  }

  if (pathname === '/api/admin/users' && method === 'GET') {
    requireRoles(db, 'ADMIN');
    const roleFilter = (params.get('role') || '').toUpperCase();
    const search = (params.get('search') || '').trim().toLowerCase();
    const users = db.users
      .filter((u) => (roleFilter ? u.role === roleFilter : true))
      .filter((u) =>
        search
          ? `${u.fullName} ${u.email} ${u.staffProfile?.employeeCode || ''}`.toLowerCase().includes(search)
          : true
      )
      .map((u) => ({
        ...toSafeUser(u),
        submittedCount: db.complaints.filter((c) => c.visitorId === u.id).length,
        activeTasks: db.complaints.filter((c) => c.assignedStaffId === u.id && c.status !== 'CLOSED' && c.status !== 'REJECTED').length,
        completedTasks: db.complaints.filter((c) => c.assignedStaffId === u.id && c.status === 'CLOSED').length,
      }));
    return { users };
  }

  if (pathname === '/api/admin/staff' && method === 'POST') {
    const admin = requireRoles(db, 'ADMIN');
    const email = String(payload.email || '').trim().toLowerCase();
    const employeeCode = String(payload.employeeCode || '').trim();
    if (db.users.some((u) => u.email === email)) {
      throw new ApiError(409, 'CONFLICT', 'A user with this email already exists.');
    }
    if (db.users.some((u) => u.staffProfile?.employeeCode === employeeCode)) {
      throw new ApiError(409, 'CONFLICT', 'Employee code already exists.');
    }
    const now = new Date().toISOString();
    const staff: StoredUser = {
      id: randomId(),
      email,
      passwordHash: await hashPasswordLocal(String(payload.password || '')),
      fullName: String(payload.fullName || '').trim(),
      phone: String(payload.phone || '').trim() || null,
      address: null,
      bio: null,
      role: 'STAFF',
      isActive: true,
      createdAt: now,
      updatedAt: now,
      staffProfile: {
        employeeCode,
        department: String(payload.department || '').trim(),
        specialization: String(payload.specialization || '').trim(),
        isAvailable: true,
        zone: String(payload.zone || '').trim() || null,
      },
    };
    db.users.push(staff);
    addLog(db, admin, 'CREATE_STAFF', 'USER', staff.id, `${staff.fullName} (${employeeCode})`);
    await saveDb(db);
    return { id: staff.id };
  }

  if (segs[1] === 'admin' && segs[2] === 'users' && segs[4] === 'status' && method === 'PATCH') {
    const admin = requireRoles(db, 'ADMIN');
    const target = db.users.find((u) => u.id === segs[3]);
    if (!target) throw new ApiError(404, 'NOT_FOUND', 'User not found.');
    if (target.id === admin.id && !payload.isActive) {
      throw new ApiError(400, 'BAD_REQUEST', 'You cannot deactivate your own admin account.');
    }
    target.isActive = Boolean(payload.isActive);
    target.updatedAt = new Date().toISOString();
    addLog(db, admin, target.isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER', 'USER', target.id, target.fullName);
    await saveDb(db);
    return { success: true };
  }

  if (pathname === '/api/admin/activity-logs' && method === 'GET') {
    requireRoles(db, 'ADMIN');
    const limit = Math.min(200, Number.parseInt(params.get('limit') || '100', 10) || 100);
    return { logs: db.activityLogs.slice(0, limit) };
  }

  if (pathname === '/api/admin/notifications/broadcast' && method === 'POST') {
    const admin = requireRoles(db, 'ADMIN');
    const audience = String(payload.audience || 'ALL');
    const title = String(payload.title || '').trim();
    const message = String(payload.message || '').trim();
    const targets = db.users.filter((u) => {
      if (!u.isActive) return false;
      if (audience === 'VISITORS') return u.role === 'VISITOR';
      if (audience === 'STAFF') return u.role === 'STAFF';
      return true;
    });
    for (const t of targets) {
      addNotification(db, { userId: t.id, type: 'ADMIN_ANNOUNCEMENT', title, message });
    }
    addLog(db, admin, 'BROADCAST_NOTIFICATION', 'NOTIFICATION', null, `${audience} (${targets.length} recipients): ${title}`);
    await saveDb(db);
    return { success: true, recipientCount: targets.length };
  }

  if (pathname === '/api/admin/reports/complaints.csv' && method === 'GET') {
    requireRoles(db, 'ADMIN');
    const headers = ['Tracking ID', 'Title', 'Park', 'Category', 'Location', 'Priority', 'Status', 'Reporter', 'Assigned Staff', 'Submitted At', 'Closed At'];
    const lines = [
      headers.map(csvEscape).join(','),
      ...db.complaints.map((c) => {
        const park = db.parks.find((p) => p.id === c.parkId)?.name || '';
        const cat = db.categories.find((x) => x.id === c.categoryId)?.name || '';
        const v = db.users.find((u) => u.id === c.visitorId)?.fullName || '';
        const s = c.assignedStaffId ? db.users.find((u) => u.id === c.assignedStaffId)?.fullName || '' : '';
        return [c.trackingId, c.title, park, cat, c.locationInPark, c.priority, c.status, v, s, c.submittedAt, c.closedAt || '']
          .map(csvEscape)
          .join(',');
      }),
    ];
    return new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  }

  throw new ApiError(404, 'NOT_FOUND', `Local route not found: ${method} ${pathname}`);
}

export const api = {
  get: <T>(path: string) => routeLocalApi('GET', path) as Promise<T>,
  post: <T>(path: string, body?: unknown) => routeLocalApi('POST', path, body) as Promise<T>,
  patch: <T>(path: string, body?: unknown) => routeLocalApi('PATCH', path, body) as Promise<T>,
  delete: <T>(path: string) => routeLocalApi('DELETE', path) as Promise<T>,
};
