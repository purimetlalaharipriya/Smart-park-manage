export type UserRole = 'VISITOR' | 'STAFF' | 'ADMIN';
export type ComplaintPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ComplaintStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED_PENDING_VERIFICATION'
  | 'CLOSED'
  | 'REJECTED'
  | 'REWORK_REQUIRED';

export interface StaffProfile {
  employeeCode: string;
  department: string;
  specialization: string;
  isAvailable: boolean;
  zone: string | null;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  address: string | null;
  bio: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  staffProfile?: StaffProfile | null;
}

export interface ParkImage {
  id: string;
  url: string;
  originalName: string;
  caption: string | null;
  storageProvider: string;
  createdAt: string;
}

export interface Park {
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
  totalComplaints?: number;
  openComplaints?: number;
  images: ParkImage[];
  coverImageUrl?: string | null;
  stats?: {
    totalComplaints: number;
    openComplaints: number;
    resolvedComplaints: number;
  };
  maintenanceHistory?: Array<{
    id: string;
    trackingId: string;
    title: string;
    categoryName: string;
    locationInPark: string;
    priority: ComplaintPriority;
    status: ComplaintStatus;
    submittedAt: string;
    closedAt: string | null;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  complaintCount: number;
}

export interface ComplaintImage {
  id: string;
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

export interface ComplaintHistoryItem {
  id: string;
  actorRole: string | null;
  actorName: string;
  fromStatus: string | null;
  toStatus: string;
  eventType: string;
  note: string | null;
  createdAt: string;
}

export interface ComplaintSummary {
  id: string;
  trackingId: string;
  title: string;
  description: string;
  locationInPark: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  parkId: string;
  parkName: string;
  parkLocationLabel: string;
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  visitorId: string;
  visitorName: string;
  visitorEmail?: string;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  assignedStaffCode: string | null;
  rejectionReason: string | null;
  reworkReason: string | null;
  resolutionSummary: string | null;
  imageCount: number;
  coverImageUrl: string | null;
  submittedAt: string;
  assignedAt: string | null;
  startedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  updatedAt: string;
}

export interface ComplaintDetail {
  id: string;
  trackingId: string;
  title: string;
  description: string;
  locationInPark: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  park: {
    id: string;
    name: string;
    address: string;
    locationLabel: string;
  };
  category: {
    id: string;
    name: string;
    icon: string | null;
  };
  visitor: {
    id: string;
    fullName: string;
    email?: string;
    phone?: string | null;
  };
  assignedStaff: {
    id: string;
    fullName: string;
    employeeCode: string | null;
    department: string | null;
    specialization: string | null;
    email?: string;
    phone?: string | null;
  } | null;
  rejectionReason: string | null;
  reworkReason: string | null;
  resolutionSummary: string | null;
  submittedAt: string;
  assignedAt: string | null;
  startedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  updatedAt: string;
  images: {
    original: ComplaintImage[];
    progress: ComplaintImage[];
    completion: ComplaintImage[];
  };
  history: ComplaintHistoryItem[];
  resolutions: Array<{
    id: string;
    submittedByName: string;
    summary: string;
    materialsUsed: string | null;
    workHours: number | null;
    verificationStatus: string;
    verifiedByName: string | null;
    verificationNote: string | null;
    submittedAt: string;
    verifiedAt: string | null;
  }>;
  assignments: Array<{
    id: string;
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
  }>;
}

export interface NotificationItem {
  id: string;
  complaintId: string | null;
  trackingId: string | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface AdminUserItem {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  address: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  submittedCount: number;
  activeTasks: number;
  completedTasks: number;
  staffProfile: StaffProfile | null;
}

export interface AdminAnalytics {
  totals: {
    totalComplaints: number;
    pendingComplaints: number;
    assignedComplaints: number;
    inProgressComplaints: number;
    pendingVerification: number;
    resolvedComplaints: number;
    rejectedComplaints: number;
    totalParks: number;
    totalStaff: number;
    totalVisitors: number;
    avgResolutionHours: number | null;
  };
  statusDistribution: Array<{ status: ComplaintStatus; count: number }>;
  categoryDistribution: Array<{ name: string; count: number }>;
  priorityDistribution: Array<{ priority: ComplaintPriority; count: number }>;
  monthlyTrends: Array<{ key: string; label: string; submitted: number; resolved: number }>;
  staffPerformance: Array<{
    id: string;
    fullName: string;
    employeeCode: string | null;
    department: string | null;
    assignedTotal: number;
    completed: number;
    inProgress: number;
    rework: number;
    pendingVerification: number;
  }>;
  parkDistribution: Array<{ name: string; total: number; openCount: number }>;
}

export interface SystemInfo {
  database: string;
  storage: {
    provider: string;
    persistentCloud: boolean;
    maxImageSizeMb: number;
    maxImagesPerUpload: number;
  };
}
