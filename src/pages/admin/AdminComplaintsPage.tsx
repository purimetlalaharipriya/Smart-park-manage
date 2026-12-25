import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Download, Filter, ClipboardList, Image } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { AdminUserItem, Category, ComplaintSummary, Park } from '../../types';
import { Button, Card, EmptyState, Spinner } from '../../components/ui/Primitives';
import { inputClassName, PriorityBadge, StatusBadge } from '../../components/ui/Badges';
import { useToast } from '../../context/ToastContext';

export function AdminComplaintsPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [complaints, setComplaints] = useState<ComplaintSummary[]>([]);
  const [parks, setParks] = useState<Park[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [staff, setStaff] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const [filters, setFilters] = useState({
    search: '',
    parkId: '',
    categoryId: '',
    priority: '',
    status: searchParams.get('status') || '',
    staffId: '',
    dateFrom: '',
    dateTo: '',
  });

  useEffect(() => {
    Promise.all([
      api.get<{ parks: Park[] }>('/api/parks?includeInactive=true'),
      api.get<{ categories: Category[] }>('/api/categories?includeInactive=true'),
      api.get<{ users: AdminUserItem[] }>('/api/admin/users?role=STAFF'),
    ])
      .then(([p, c, s]) => {
        setParks(p.parks);
        setCategories(c.categories);
        setStaff(s.users);
      })
      .catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v.trim()) params.set(k, v.trim());
    });
    params.set('limit', '100');
    try {
      const data = await api.get<{ complaints: ComplaintSummary[]; pagination: { total: number } }>(
        `/api/complaints?${params.toString()}`
      );
      setComplaints(data.complaints);
      setTotal(data.pagination.total);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const exportCsv = async () => {
    try {
      const blob = await api.get<Blob>('/api/admin/reports/complaints.csv');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smartpark-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV report downloaded');
    } catch (e) {
      toast.error('Export failed', e instanceof Error ? e.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14532D]">Complaint Management</h1>
          <p className="text-sm text-gray-600">
            Showing {complaints.length} of {total} complaints across all city parks.
          </p>
        </div>
        <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCsv}>
          Export CSV
        </Button>
      </div>

      {/* Multi-Criteria Filter Panel */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#166534]">
            <Filter className="h-3.5 w-3.5" /> Search & Filter Complaints
          </span>
          <button
            type="button"
            onClick={() =>
              setFilters({
                search: '',
                parkId: '',
                categoryId: '',
                priority: '',
                status: '',
                staffId: '',
                dateFrom: '',
                dateTo: '',
              })
            }
            className="text-xs font-semibold text-[#166534] hover:underline cursor-pointer"
          >
            Reset all filters
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search tracking ID, title, park, location..."
              className={`${inputClassName} pl-9`}
            />
          </div>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className={inputClassName}
          >
            <option value="">All Statuses</option>
            <option value="OPEN">All Open</option>
            <option value="PENDING">Pending (Submitted / Review)</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED_PENDING_VERIFICATION">Pending Verification</option>
            <option value="REWORK_REQUIRED">Rework Required</option>
            <option value="CLOSED">Closed & Verified</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
            className={inputClassName}
          >
            <option value="">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select
            value={filters.parkId}
            onChange={(e) => setFilters({ ...filters, parkId: e.target.value })}
            className={inputClassName}
          >
            <option value="">All Parks</option>
            {parks.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={filters.categoryId}
            onChange={(e) => setFilters({ ...filters, categoryId: e.target.value })}
            className={inputClassName}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={filters.staffId}
            onChange={(e) => setFilters({ ...filters, staffId: e.target.value })}
            className={inputClassName}
          >
            <option value="">Any Assigned Staff</option>
            <option value="UNASSIGNED">Unassigned Only</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
              className={inputClassName}
              aria-label="From date"
            />
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
              className={inputClassName}
              aria-label="To date"
            />
          </div>
        </div>
      </Card>

      {loading ? (
        <Spinner />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-7 w-7" />}
          title="No complaints match your filters"
          description="Try broadening your search criteria or resetting filters."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-[#F0FDF4]">
                <tr className="border-b border-green-100 text-xs font-semibold uppercase tracking-wide text-[#14532D]">
                  <th className="px-4 py-3">Tracking ID</th>
                  <th className="px-4 py-3">Complaint & Park</th>
                  <th className="px-4 py-3">Reporter</th>
                  <th className="px-4 py-3">Staff</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-50">
                {complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F0FDF4]/60">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#166534]">
                      <div>{c.trackingId}</div>
                      {c.imageCount > 0 && (
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-normal text-gray-500">
                          <Image className="h-3 w-3" /> {c.imageCount}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">{c.title}</p>
                      <p className="text-xs text-gray-500">
                        {c.parkName} • {c.categoryName}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-gray-800">{c.visitorName}</p>
                      <p className="text-gray-500">{c.visitorEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {c.assignedStaffName ? (
                        <span className="font-medium text-[#14532D]">{c.assignedStaffName}</span>
                      ) : (
                        <span className="text-amber-700 font-medium">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} compact />
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(c.submittedAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/complaints/${c.id}`}>
                        <Button size="sm" variant={c.status === 'RESOLVED_PENDING_VERIFICATION' ? 'primary' : 'outline'}>
                          {c.status === 'RESOLVED_PENDING_VERIFICATION' ? 'Verify' : 'Manage'}
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
