import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  Wrench,
  CheckCircle2,
  XCircle,
  Trees,
  HardHat,
  ArrowRight,
  Database,
  Cloud,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { api } from '../../lib/api';
import { formatDate, STATUS_META } from '../../lib/format';
import type { AdminAnalytics, ComplaintSummary, SystemInfo } from '../../types';
import { Button, Card, Spinner, StatCard } from '../../components/ui/Primitives';
import { PriorityBadge, StatusBadge } from '../../components/ui/Badges';

export function AdminDashboard() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [system, setSystem] = useState<SystemInfo | null>(null);
  const [recent, setRecent] = useState<ComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<{ analytics: AdminAnalytics; system: SystemInfo }>('/api/admin/analytics'),
      api.get<{ complaints: ComplaintSummary[] }>('/api/complaints?limit=6'),
    ])
      .then(([a, r]) => {
        setAnalytics(a.analytics);
        setSystem(a.system);
        setRecent(r.complaints);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !analytics) return <Spinner label="Loading administrator analytics..." />;

  const { totals } = analytics;
  const statusPieData = analytics.statusDistribution
    .filter((s) => s.count > 0)
    .map((s) => ({
      name: STATUS_META[s.status].short,
      value: s.count,
      color: STATUS_META[s.status].chartColor,
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-civic-pattern p-6 text-white shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#86EFAC]">Municipal Admin Console</p>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Operations Overview</h1>
          <p className="mt-1 text-sm text-green-100/85">
            Monitor complaints, dispatch field staff, verify repairs, and manage city parks in real time.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/complaints?status=RESOLVED_PENDING_VERIFICATION">
            <Button variant="secondary" icon={<CheckCircle2 className="h-4 w-4" />}>
              Verify Queue ({totals.pendingVerification})
            </Button>
          </Link>
          <Link to="/admin/parks">
            <Button
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              icon={<Trees className="h-4 w-4" />}
            >
              Manage Parks
            </Button>
          </Link>
        </div>
      </div>

      {/* Infrastructure status indicator */}
      {system && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-green-200 bg-white px-4 py-2.5 text-xs text-gray-700">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#14532D]">
            <Database className="h-4 w-4 text-[#166534]" />
            DB: <span className="uppercase">{system.database}</span>
          </span>
          <span className="text-gray-300">|</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#14532D]">
            <Cloud className="h-4 w-4 text-[#166534]" />
            Image Storage: <span className="uppercase">{system.storage.provider}</span>
          </span>
          {!system.storage.persistentCloud && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800 ring-1 ring-amber-200">
              <AlertTriangle className="h-3.5 w-3.5" />
              Dev local storage active — configure Cloudinary/Supabase for production
            </span>
          )}
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Complaints" value={totals.totalComplaints} icon={<ClipboardList className="h-5 w-5" />} accent="green" />
        <StatCard label="Pending Review" value={totals.pendingComplaints} icon={<Clock className="h-5 w-5" />} accent="sky" hint={`${totals.assignedComplaints} assigned`} />
        <StatCard label="In Progress" value={totals.inProgressComplaints} icon={<Wrench className="h-5 w-5" />} accent="amber" hint={`${totals.pendingVerification} awaiting verify`} />
        <StatCard label="Resolved & Closed" value={totals.resolvedComplaints} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" hint={totals.avgResolutionHours !== null ? `Avg ${totals.avgResolutionHours}h` : 'No closed tickets yet'} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Rejected" value={totals.rejectedComplaints} icon={<XCircle className="h-5 w-5" />} accent="rose" />
        <StatCard label="Awaiting Verify" value={totals.pendingVerification} icon={<CheckCircle2 className="h-5 w-5" />} accent="teal" />
        <StatCard label="Total Parks" value={totals.totalParks} icon={<Trees className="h-5 w-5" />} accent="green" />
        <StatCard label="Maintenance Staff" value={totals.totalStaff} icon={<HardHat className="h-5 w-5" />} accent="emerald" hint={`${totals.totalVisitors} citizens`} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-[#14532D]">Monthly Complaint Trends</h2>
          <p className="text-xs text-gray-500">Submitted vs. Verified & Closed complaints over the last 6 months</p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.monthlyTrends}>
                <defs>
                  <linearGradient id="subGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#166534" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#166534" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="resGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCFCE7" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#4B5563' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4B5563' }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="submitted" name="Submitted" stroke="#166534" fill="url(#subGrad)" strokeWidth={2.5} />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#22C55E" fill="url(#resGrad)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-[#14532D]">Status Distribution</h2>
          <p className="text-xs text-gray-500">Live breakdown across all workflow states</p>
          <div className="mt-4 h-64">
            {statusPieData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-gray-400">
                No complaints recorded yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={3}
                  >
                    {statusPieData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Category Distribution */}
      <Card className="p-6">
        <h2 className="text-base font-bold text-[#14532D]">Complaints by Category</h2>
        <p className="text-xs text-gray-500">Identify recurring maintenance needs across city parks</p>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.categoryDistribution} margin={{ bottom: 28 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DCFCE7" />
              <XAxis
                dataKey="name"
                interval={0}
                angle={-22}
                textAnchor="end"
                height={60}
                tick={{ fontSize: 11, fill: '#374151' }}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#4B5563' }} />
              <Tooltip />
              <Bar dataKey="count" name="Complaints" fill="#166534" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Recent Complaints + Staff Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#14532D]">Recent Complaints</h2>
            <Link to="/admin/complaints" className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:underline">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">No complaints submitted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-green-100 text-xs font-semibold uppercase text-gray-500">
                    <th className="pb-2 pr-3">ID</th>
                    <th className="pb-2 pr-3">Issue</th>
                    <th className="pb-2 pr-3">Priority</th>
                    <th className="pb-2 pr-3">Status</th>
                    <th className="pb-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-green-50">
                  {recent.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F0FDF4]/60">
                      <td className="py-2.5 pr-3 font-mono text-xs font-bold text-[#166534]">
                        <Link to={`/complaints/${c.id}`} className="hover:underline">
                          {c.trackingId}
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-gray-900 line-clamp-1">{c.title}</p>
                        <p className="text-xs text-gray-500">{c.parkName}</p>
                      </td>
                      <td className="py-2.5 pr-3">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={c.status} compact />
                      </td>
                      <td className="py-2.5 text-xs text-gray-500">{formatDate(c.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#14532D]">Staff Performance</h2>
            <Link to="/admin/staff" className="text-xs font-semibold text-[#166534] hover:underline">
              Manage staff
            </Link>
          </div>
          {analytics.staffPerformance.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
              No maintenance staff added yet.
            </p>
          ) : (
            <div className="space-y-3">
              {analytics.staffPerformance.map((s) => (
                <div key={s.id} className="rounded-xl border border-green-100 bg-[#F0FDF4]/60 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#14532D]">{s.fullName}</p>
                      <p className="text-xs text-gray-500">
                        {s.employeeCode} • {s.department}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-bold text-[#14532D]">
                      {s.completed} closed
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium text-gray-600">
                    <span>Active: {s.inProgress}</span>
                    <span>Verify: {s.pendingVerification}</span>
                    <span className={s.rework > 0 ? 'text-orange-700 font-bold' : ''}>Rework: {s.rework}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
