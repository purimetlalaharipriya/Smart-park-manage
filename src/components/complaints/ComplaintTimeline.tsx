import React from 'react';
import { Check, Clock, AlertTriangle, XCircle } from 'lucide-react';
import type { ComplaintHistoryItem, ComplaintStatus } from '../../types';
import { formatDateTime } from '../../lib/format';
import { StatusBadge } from '../ui/Badges';

const WORKFLOW_STEPS: { status: ComplaintStatus; label: string }[] = [
  { status: 'SUBMITTED', label: 'Submitted' },
  { status: 'UNDER_REVIEW', label: 'Reviewed' },
  { status: 'ASSIGNED', label: 'Assigned' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'RESOLVED_PENDING_VERIFICATION', label: 'Verification' },
  { status: 'CLOSED', label: 'Closed' },
];

export function ComplaintStatusStepper({ status }: { status: ComplaintStatus }) {
  if (status === 'REJECTED') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        <XCircle className="h-5 w-5 shrink-0" />
        <span className="font-semibold">This complaint was rejected during administrative review.</span>
      </div>
    );
  }

  const activeIdx =
    status === 'REWORK_REQUIRED'
      ? 3
      : WORKFLOW_STEPS.findIndex((s) => s.status === status);

  return (
    <div className="space-y-2">
      {status === 'REWORK_REQUIRED' && (
        <div className="flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-medium text-orange-900">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Rework was requested by the administrator. Returned to maintenance staff for follow-up.
        </div>
      )}
      <div className="flex items-center gap-1 overflow-x-auto pb-2">
        {WORKFLOW_STEPS.map((step, idx) => {
          const completed = activeIdx > idx || status === 'CLOSED';
          const current = activeIdx === idx && status !== 'CLOSED';
          return (
            <React.Fragment key={step.status}>
              <div className="flex min-w-[84px] flex-1 flex-col items-center text-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                    completed
                      ? 'border-[#166534] bg-[#166534] text-white'
                      : current
                      ? 'border-[#22C55E] bg-[#DCFCE7] text-[#14532D] ring-4 ring-green-100'
                      : 'border-gray-200 bg-white text-gray-400'
                  }`}
                >
                  {completed ? <Check className="h-4 w-4" /> : idx + 1}
                </div>
                <span
                  className={`mt-1.5 text-[11px] font-semibold ${
                    completed || current ? 'text-[#14532D]' : 'text-gray-400'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {idx < WORKFLOW_STEPS.length - 1 && (
                <div
                  className={`mb-5 h-0.5 min-w-[16px] flex-1 rounded ${
                    activeIdx > idx || status === 'CLOSED' ? 'bg-[#166534]' : 'bg-gray-200'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

export function ComplaintTimeline({ history }: { history: ComplaintHistoryItem[] }) {
  if (history.length === 0) {
    return <p className="text-sm text-gray-500">No activity recorded yet.</p>;
  }

  return (
    <ol className="relative ml-2.5 space-y-5 border-l-2 border-green-200 pl-6">
      {history.map((item) => (
        <li key={item.id} className="relative">
          <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#166534] bg-[#DCFCE7]" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={item.toStatus as ComplaintStatus} compact />
            <span className="text-xs font-semibold text-[#14532D]">{item.actorName}</span>
            {item.actorRole && (
              <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-gray-600">
                {item.actorRole}
              </span>
            )}
            <span className="ml-auto inline-flex items-center gap-1 text-xs text-gray-500">
              <Clock className="h-3.5 w-3.5" />
              {formatDateTime(item.createdAt)}
            </span>
          </div>
          {item.note && (
            <p className="mt-1.5 rounded-lg border border-green-100 bg-[#F0FDF4]/60 px-3 py-2 text-sm text-gray-700">
              {item.note}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
