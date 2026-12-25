import React, { useCallback, useEffect, useState } from 'react';
import { Search, Users, UserCheck, UserX } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { formatDate } from '../../lib/format';
import type { AdminUserItem } from '../../types';
import { Button, Card, EmptyState, Spinner } from '../../components/ui/Primitives';
import { inputClassName } from '../../components/ui/Badges';

export function AdminVisitorsPage() {
  const toast = useToast();
  const [visitors, setVisitors] = useState<AdminUserItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const q = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
    try {
      const data = await api.get<{ users: AdminUserItem[] }>(`/api/admin/users?role=VISITOR${q}`);
      setVisitors(data.users);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const toggleActive = async (v: AdminUserItem) => {
    try {
      await api.patch(`/api/admin/users/${v.id}/status`, { isActive: !v.isActive });
      toast.success(v.isActive ? 'Citizen account deactivated' : 'Citizen account activated');
      await load();
    } catch (e) {
      toast.error('Update failed', e instanceof Error ? e.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14532D]">Visitor / Citizen Accounts</h1>
          <p className="text-sm text-gray-600">Review registered citizens and manage account access.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className={`${inputClassName} pl-9`}
          />
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : visitors.length === 0 ? (
        <EmptyState
          icon={<Users className="h-7 w-7" />}
          title="No citizens found"
          description="Registered citizen accounts will appear here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#F0FDF4]">
                <tr className="border-b border-green-100 text-xs font-semibold uppercase text-[#14532D]">
                  <th className="px-4 py-3">Citizen</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Complaints</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-50">
                {visitors.map((v) => (
                  <tr key={v.id} className="hover:bg-[#F0FDF4]/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#14532D]">{v.fullName}</p>
                      <p className="text-xs text-gray-500">{v.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{v.phone || '—'}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#166534]">{v.submittedCount} submitted</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDate(v.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          v.isActive ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {v.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant={v.isActive ? 'outline' : 'secondary'}
                        icon={v.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                        onClick={() => toggleActive(v)}
                      >
                        {v.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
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
