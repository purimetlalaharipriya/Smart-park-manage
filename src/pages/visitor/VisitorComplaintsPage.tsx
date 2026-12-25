import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, FilePlus2, ClipboardList, Image } from 'lucide-react';
import { api } from '../../lib/api';
import type { ComplaintSummary } from '../../types';
import { Button, Card, EmptyState, Spinner } from '../../components/ui/Primitives';
import { inputClassName, PriorityBadge, StatusBadge } from '../../components/ui/Badges';
import { formatDate } from '../../lib/format';

export function VisitorComplaintsPage() {
  const [complaints, setComplaints] = useState<ComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);
    try {
      const data = await api.get<{ complaints: ComplaintSummary[] }>(`/api/complaints?${params.toString()}`);
      setComplaints(data.complaints);
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14532D]">My Complaints</h1>
          <p className="text-sm text-gray-600">Search and review all maintenance reports you have submitted.</p>
        </div>
        <Link to="/visitor/submit">
          <Button icon={<FilePlus2 className="h-4 w-4" />}>Submit Complaint</Button>
        </Link>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by tracking ID, park name, title, or spot..."
              className={`${inputClassName} pl-9`}
            />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClassName}>
            <option value="">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED_PENDING_VERIFICATION">Pending Verification</option>
            <option value="REWORK_REQUIRED">Rework Required</option>
            <option value="CLOSED">Closed & Verified</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
      </Card>

      {loading ? (
        <Spinner />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-7 w-7" />}
          title="No matching complaints"
          description={search || status ? 'Try clearing your search or status filter.' : 'You have not submitted any complaints yet.'}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {complaints.map((c) => (
            <Link
              key={c.id}
              to={`/complaints/${c.id}`}
              className="group flex flex-col rounded-2xl border border-green-100 bg-white p-5 shadow-sm transition hover:border-green-300 hover:shadow-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#166534]">{c.trackingId}</span>
                <div className="flex items-center gap-1.5">
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} compact />
                </div>
              </div>
              <h3 className="mt-2.5 text-base font-bold text-[#14532D] group-hover:text-[#166534]">{c.title}</h3>
              <p className="mt-1 text-xs text-gray-500">
                {c.parkName} • {c.categoryName} • {c.locationInPark}
              </p>
              <p className="mt-2 line-clamp-2 text-sm text-gray-600">{c.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-green-50 pt-3 text-xs text-gray-500">
                <span>Submitted {formatDate(c.submittedAt)}</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#166534]">
                  <Image className="h-3.5 w-3.5" />
                  {c.imageCount} photo{c.imageCount === 1 ? '' : 's'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
