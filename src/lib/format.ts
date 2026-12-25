import type { ComplaintPriority, ComplaintStatus } from '../types';

export const STATUS_META: Record<
  ComplaintStatus,
  { label: string; short: string; className: string; dot: string; chartColor: string }
> = {
  SUBMITTED: {
    label: 'Submitted',
    short: 'Submitted',
    className: 'bg-sky-50 text-sky-800 ring-sky-200',
    dot: 'bg-sky-500',
    chartColor: '#0284C7',
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    short: 'Reviewing',
    className: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
    dot: 'bg-indigo-500',
    chartColor: '#6366F1',
  },
  ASSIGNED: {
    label: 'Assigned',
    short: 'Assigned',
    className: 'bg-amber-50 text-amber-800 ring-amber-200',
    dot: 'bg-amber-500',
    chartColor: '#D97706',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    short: 'In Progress',
    className: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    dot: 'bg-emerald-500',
    chartColor: '#10B981',
  },
  RESOLVED_PENDING_VERIFICATION: {
    label: 'Pending Verification',
    short: 'Awaiting Verify',
    className: 'bg-teal-50 text-teal-800 ring-teal-200',
    dot: 'bg-teal-500',
    chartColor: '#0D9488',
  },
  CLOSED: {
    label: 'Closed & Verified',
    short: 'Closed',
    className: 'bg-[#DCFCE7] text-[#14532D] ring-green-300',
    dot: 'bg-[#166534]',
    chartColor: '#166534',
  },
  REJECTED: {
    label: 'Rejected',
    short: 'Rejected',
    className: 'bg-rose-50 text-rose-800 ring-rose-200',
    dot: 'bg-rose-500',
    chartColor: '#E11D48',
  },
  REWORK_REQUIRED: {
    label: 'Rework Required',
    short: 'Rework',
    className: 'bg-orange-50 text-orange-800 ring-orange-200',
    dot: 'bg-orange-500',
    chartColor: '#EA580C',
  },
};

export const PRIORITY_META: Record<
  ComplaintPriority,
  { label: string; className: string; chartColor: string }
> = {
  LOW: { label: 'Low', className: 'bg-slate-100 text-slate-700 ring-slate-200', chartColor: '#64748B' },
  MEDIUM: { label: 'Medium', className: 'bg-green-50 text-green-800 ring-green-200', chartColor: '#22C55E' },
  HIGH: { label: 'High', className: 'bg-amber-50 text-amber-800 ring-amber-200', chartColor: '#F59E0B' },
  CRITICAL: { label: 'Critical', className: 'bg-red-50 text-red-800 ring-red-200', chartColor: '#DC2626' },
};

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function roleDashboardPath(role: string): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'STAFF') return '/staff';
  return '/visitor';
}
