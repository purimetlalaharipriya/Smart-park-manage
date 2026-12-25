import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ClipboardList, Image } from 'lucide-react';
import { api } from '../../lib/api';
import type { ComplaintSummary } from '../../types';
import { Button, Card, EmptyState, Spinner } from '../../components/ui/Primitives';
import { inputClassName, PriorityBadge, StatusBadge } from '../../components/ui/Badges';
import { formatDate } from '../../lib/format';

export function StaffTasksPage() {
  const [tasks, setTasks] = useState<ComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);
    if (priority) params.set('priority', priority);
    try {
      const data = await api.get<{ complaints: ComplaintSummary[] }>(`/api/complaints?${params.toString()}`);
      setTasks(data.complaints);
    } finally {
      setLoading(false);
    }
  }, [search, status, priority]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14532D]">Assigned Maintenance Tasks</h1>
        <p className="text-sm text-gray-600">Filter your assigned work orders, upload progress photos, and submit resolutions.</p>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search task ID, park, or description..."
              className={`${inputClassName} pl-9`}
            />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClassName}>
            <option value="">All Statuses</option>
            <option value="ASSIGNED">Pending Acceptance</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="REWORK_REQUIRED">Rework Required</option>
            <option value="RESOLVED_PENDING_VERIFICATION">Awaiting Verification</option>
            <option value="CLOSED">Approved & Closed</option>
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClassName}>
            <option value="">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>
      </Card>

      {loading ? (
        <Spinner />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-7 w-7" />}
          title="No tasks match your filters"
          description="Try clearing the search or selecting All Statuses."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tasks.map((t) => (
            <Card key={t.id} className="flex flex-col p-5 transition hover:border-green-300 hover:shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#166534]">{t.trackingId}</span>
                <div className="flex gap-1.5">
                  <PriorityBadge priority={t.priority} />
                  <StatusBadge status={t.status} compact />
                </div>
              </div>
              <h3 className="mt-2.5 text-base font-bold text-[#14532D]">{t.title}</h3>
              <p className="mt-1 text-xs text-gray-500">
                {t.parkName} • {t.locationInPark}
              </p>
              <p className="mt-2 line-clamp-2 flex-1 text-sm text-gray-600">{t.description}</p>
              {t.status === 'REWORK_REQUIRED' && t.reworkReason && (
                <p className="mt-2 rounded-lg bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-900 border border-orange-200">
                  Rework: {t.reworkReason}
                </p>
              )}
              <div className="mt-4 flex items-center justify-between border-t border-green-50 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                  <Image className="h-3.5 w-3.5 text-[#166534]" />
                  {t.imageCount} photo{t.imageCount === 1 ? '' : 's'} • {formatDate(t.assignedAt || t.submittedAt)}
                </span>
                <Link to={`/complaints/${t.id}`}>
                  <Button size="sm" variant={t.status === 'REWORK_REQUIRED' ? 'amber' : 'primary'}>
                    Manage Task
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
