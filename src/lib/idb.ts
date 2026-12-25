import type { ComplaintPriority, ComplaintStatus, UserRole } from '../types';

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string | null;
  address: string | null;
  bio: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  staffProfile?: {
    employeeCode: string;
    department: string;
    specialization: string;
    isAvailable: boolean;
    zone: string | null;
  } | null;
}

export interface StoredParkImage {
  id: string;
  parkId: string;
  url: string;
  originalName: string;
  caption: string | null;
  storageProvider: string;
  createdAt: string;
}

export interface StoredPark {
  id: string;
  name: string;
  slug: string;
  description: string;
  address: string;
  locationLabel: string;
  areaAcres: number | null;
  openingHours: string | null;
  facilities: string | null;
  latitude: number | null;
  longitude: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export interface StoredComplaint {
  id: string;
  trackingId: string;
  visitorId: string;
  parkId: string;
  categoryId: string;
  assignedStaffId: string | null;
  title: string;
  description: string;
  locationInPark: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  rejectionReason: string | null;
  reworkReason: string | null;
  resolutionSummary: string | null;
  submittedAt: string;
  assignedAt: string | null;
  startedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  updatedAt: string;
}

export interface StoredAssignment {
  id: string;
  complaintId: string;
  staffId: string;
  staffName: string;
  staffCode: string | null;
  assignedByName: string | null;
  notes: string | null;
  status: string;
  assignedAt: string;
  acceptedAt: string | null;
  completedAt: string | null;
  isCurrent: boolean;
}

export interface StoredHistory {
  id: string;
  complaintId: string;
  actorId: string | null;
  actorRole: string | null;
  actorName: string;
  fromStatus: string | null;
  toStatus: string;
  eventType: string;
  note: string | null;
  isPublic: boolean;
  createdAt: string;
}

export interface StoredComplaintImage {
  id: string;
  complaintId: string;
  stage: 'ORIGINAL' | 'PROGRESS' | 'COMPLETION';
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  caption: string | null;
  storageProvider: string;
  createdAt: string;
}

export interface StoredResolution {
  id: string;
  complaintId: string;
  submittedByName: string;
  summary: string;
  materialsUsed: string | null;
  workHours: number | null;
  verificationStatus: 'PENDING' | 'APPROVED' | 'REWORK_REQUIRED';
  verifiedByName: string | null;
  verificationNote: string | null;
  submittedAt: string;
  verifiedAt: string | null;
}

export interface StoredNotification {
  id: string;
  userId: string;
  complaintId: string | null;
  trackingId: string | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface StoredActivityLog {
  id: string;
  actorName: string;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
}

export interface SmartParkDB {
  version: number;
  sequences: Record<number, number>;
  users: StoredUser[];
  parks: StoredPark[];
  parkImages: StoredParkImage[];
  categories: StoredCategory[];
  complaints: StoredComplaint[];
  assignments: StoredAssignment[];
  history: StoredHistory[];
  complaintImages: StoredComplaintImage[];
  resolutions: StoredResolution[];
  notifications: StoredNotification[];
  activityLogs: StoredActivityLog[];
}

const IDB_NAME = 'smartpark-direct-db';
const IDB_VERSION = 1;
const IDB_STORE = 'kv';
const STATE_KEY = 'smartpark_state_v1';
const LS_FALLBACK_KEY = 'smartpark_state_fallback_v1';
export const SESSION_KEY = 'smartpark_direct_session_user_id';

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function readDbState(): Promise<SmartParkDB | null> {
  try {
    const db = await openIdb();
    return await new Promise<SmartParkDB | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(STATE_KEY);
      req.onsuccess = () => resolve((req.result as SmartParkDB | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      return raw ? (JSON.parse(raw) as SmartParkDB) : null;
    } catch {
      return null;
    }
  }
}

export async function writeDbState(state: SmartParkDB): Promise<void> {
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(state));
  }
}

export async function clearDbState(): Promise<void> {
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(LS_FALLBACK_KEY);
  } catch {
    // ignore
  }
}
