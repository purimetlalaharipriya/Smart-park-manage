import React from 'react';
import { PRIORITY_META, STATUS_META } from '../../lib/format';
import type { ComplaintPriority, ComplaintStatus } from '../../types';

export function StatusBadge({ status, compact = false }: { status: ComplaintStatus; compact?: boolean }) {
  const meta = STATUS_META[status] || STATUS_META.SUBMITTED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${meta.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {compact ? meta.short : meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: ComplaintPriority }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.MEDIUM;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

export function FieldLabel({
  htmlFor,
  children,
  required,
  hint,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium text-[#1F2937]">
        {children}
        {required && <span className="ml-0.5 text-red-600">*</span>}
      </label>
      {hint && <span className="text-xs text-gray-500">{hint}</span>}
    </div>
  );
}

export const inputClassName =
  'w-full rounded-lg border border-green-200 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder-gray-400 transition focus:border-[#166534] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/30 disabled:bg-gray-50';
