import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { AdminAnalytics } from '../../types';
import { Button, Card, Spinner, StatCard } from '../../components/ui/Primitives';
import { ClipboardList, CheckCircle2, Clock, Trees } from 'lucide-react';
import { PRIORITY_META, STATUS_META } from '../../lib/format';

export function AdminReportsPage() {
  const toast = useToast();
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ analytics: AdminAnalytics }>('/api/admin/analytics')
      .then((d) => setAnalytics(d.analytics))
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = async () => {
    try {
      const blob = await api.get<Blob>('/api/admin/reports/complaints.csv');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `smartpark-analytics-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV report downloaded');
    } catch (e) {
      toast.error('Export failed', e instanceof Error ? e.message : undefined);
    }
  };

  if (loading || !analytics) return <Spinner />;

  const { totals } = analytics;
  const resolutionRate =
    totals.totalComplaints > 0 ? Math.round((totals.resolvedComplaints / totals.totalComplaints) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14532D]">Reports & Analytics</h1>
          <p className="text-sm text-gray-600">Executive summary of park maintenance volume, speed, and staff output.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
            Print Report
          </Button>
          <Button icon={<Download className="h-4 w-4" />} onClick={exportCsv}>
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Complaints" value={totals.totalComplaints} icon={<ClipboardList className="h-5 w-5" />} />
        <StatCard label="Resolution Rate" value={`${resolutionRate}%`} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
        <StatCard
          label="Avg Resolution Time"
          value={totals.avgResolutionHours !== null ? `${totals.avgResolutionHours}h` : '—'}
          icon={<Clock className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard label="Managed Parks" value={totals.totalParks} icon={<Trees className="h-5 w-5" />} accent="green" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-base font-bold text-[#14532D]">Complaints by Park</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.parkDistribution} margin={{ bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCFCE7" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={55} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" name="Total" fill="#166534" radius={[5, 5, 0, 0]} />
                <Bar dataKey="openCount" name="Open" fill="#22C55E" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold text-[#14532D]">Breakdown by Priority & Status</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            {analytics.priorityDistribution.map((p) => (
              <div key={p.priority} className="rounded-xl border border-green-100 bg-[#F0FDF4]/60 p-3">
                <p className="text-xs font-semibold text-gray-500">{PRIORITY_META[p.priority].label} Priority</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#14532D]">{p.count}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-green-100 pt-4 text-xs">
            {analytics.statusDistribution.map((s) => (
              <div key={s.status} className="flex items-center justify-between">
                <span className="font-medium text-gray-700">{STATUS_META[s.status].label}</span>
                <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-bold text-[#14532D]">{s.count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="mb-3 text-base font-bold text-[#14532D]">Staff Performance Summary</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-green-100 text-xs font-semibold uppercase text-gray-500">
                <th className="pb-2">Staff</th>
                <th className="pb-2">Department</th>
                <th className="pb-2 text-right">Assigned Total</th>
                <th className="pb-2 text-right">Active</th>
                <th className="pb-2 text-right">Pending Verify</th>
                <th className="pb-2 text-right">Rework</th>
                <th className="pb-2 text-right">Closed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-green-50">
              {analytics.staffPerformance.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-gray-500">
                    No staff records yet.
                  </td>
                </tr>
              ) : (
                analytics.staffPerformance.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 font-semibold text-[#14532D]">
                      {s.fullName} <span className="font-mono text-xs text-gray-400">{s.employeeCode}</span>
                    </td>
                    <td className="py-2.5 text-xs text-gray-600">{s.department || '—'}</td>
                    <td className="py-2.5 text-right">{s.assignedTotal}</td>
                    <td className="py-2.5 text-right">{s.inProgress}</td>
                    <td className="py-2.5 text-right">{s.pendingVerification}</td>
                    <td className="py-2.5 text-right text-orange-700 font-semibold">{s.rework}</td>
                    <td className="py-2.5 text-right font-bold text-[#166534]">{s.completed}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
