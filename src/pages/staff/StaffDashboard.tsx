import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Clock, Wrench, CheckCircle2, RotateCcw, ArrowRight, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { ComplaintSummary } from '../../types';
import { Button, Card, EmptyState, Spinner, StatCard } from '../../components/ui/Primitives';
import { PriorityBadge, StatusBadge } from '../../components/ui/Badges';
import { formatDate } from '../../lib/format';

interface StaffSummary {
  totalAssigned: number;
  pendingAcceptance: number;
  inProgress: number;
  pendingVerification: number;
  completed: number;
  reworkRequired: number;
}

export function StaffDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<StaffSummary | null>(null);
  const [tasks, setTasks] = useState<ComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<{ summary: StaffSummary }>('/api/staff/summary'),
      api.get<{ complaints: ComplaintSummary[] }>('/api/complaints?limit=8'),
    ])
      .then(([s, c]) => {
        setSummary(s.summary);
        setTasks(c.complaints);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading staff dashboard..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-civic-pattern p-6 text-white shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#86EFAC]">
            Maintenance Staff Portal {user?.staffProfile ? `• ${user.staffProfile.employeeCode}` : ''}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold">{user?.fullName}</h1>
          <p className="mt-1 text-sm text-green-100/85">
            {user?.staffProfile
              ? `${user.staffProfile.department} — ${user.staffProfile.specialization}`
              : 'View assigned park maintenance tasks, post progress photos, and submit completion reports.'}
          </p>
        </div>
        <Link to="/staff/tasks">
          <Button variant="secondary" icon={<ClipboardList className="h-4 w-4" />}>
            View All Tasks
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Assigned" value={summary?.totalAssigned ?? 0} icon={<ClipboardList className="h-5 w-5" />} accent="green" />
        <StatCard label="Pending Accept" value={summary?.pendingAcceptance ?? 0} icon={<Clock className="h-5 w-5" />} accent="sky" />
        <StatCard label="In Progress" value={summary?.inProgress ?? 0} icon={<Wrench className="h-5 w-5" />} accent="amber" />
        <StatCard label="Rework Needed" value={summary?.reworkRequired ?? 0} icon={<RotateCcw className="h-5 w-5" />} accent="rose" />
        <StatCard label="Completed" value={summary?.completed ?? 0} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
      </div>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#14532D]">Recent Assigned Tasks</h2>
            <p className="text-xs text-gray-500">All completed work requires administrator verification before closing.</p>
          </div>
          <Link to="/staff/tasks" className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:underline">
            Manage tasks <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-7 w-7" />}
            title="No tasks assigned yet"
            description="When an administrator assigns a park maintenance task to you, it will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-green-100 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="pb-2.5 pr-4">Tracking ID</th>
                  <th className="pb-2.5 pr-4">Task & Location</th>
                  <th className="pb-2.5 pr-4">Priority</th>
                  <th className="pb-2.5 pr-4">Status</th>
                  <th className="pb-2.5 pr-4">Assigned</th>
                  <th className="pb-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-50">
                {tasks.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F0FDF4]/60">
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-[#166534]">{t.trackingId}</td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-gray-900">{t.title}</p>
                      <p className="text-xs text-gray-500">
                        {t.parkName} • {t.locationInPark}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={t.status} compact />
                    </td>
                    <td className="py-3 pr-4 text-xs text-gray-500">{formatDate(t.assignedAt || t.submittedAt)}</td>
                    <td className="py-3 text-right">
                      <Link to={`/complaints/${t.id}`}>
                        <Button size="sm" variant={t.status === 'REWORK_REQUIRED' ? 'amber' : 'outline'}>
                          Open Task
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
