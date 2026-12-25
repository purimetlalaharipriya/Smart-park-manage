import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, ClipboardList, Clock, Wrench, CheckCircle2, ArrowRight, Trees } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { ComplaintSummary } from '../../types';
import { Button, Card, EmptyState, Spinner, StatCard } from '../../components/ui/Primitives';
import { PriorityBadge, StatusBadge } from '../../components/ui/Badges';
import { formatDate } from '../../lib/format';

interface VisitorSummary {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  rejected: number;
}

export function VisitorDashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<VisitorSummary | null>(null);
  const [recent, setRecent] = useState<ComplaintSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<{ summary: VisitorSummary }>('/api/complaints/visitor-summary'),
      api.get<{ complaints: ComplaintSummary[] }>('/api/complaints?limit=5'),
    ])
      .then(([s, c]) => {
        setSummary(s.summary);
        setRecent(c.complaints);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading your dashboard..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-civic-pattern p-6 text-white shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#86EFAC]">Citizen Dashboard</p>
          <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Hello, {user?.fullName}</h1>
          <p className="mt-1 text-sm text-green-100/85">
            Track your reported park issues or submit a new maintenance request with camera photographs.
          </p>
        </div>
        <Link to="/visitor/submit">
          <Button variant="secondary" size="lg" icon={<FilePlus2 className="h-5 w-5" />}>
            Submit New Complaint
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Submitted"
          value={summary?.total ?? 0}
          icon={<ClipboardList className="h-5 w-5" />}
          accent="green"
        />
        <StatCard
          label="Pending Review"
          value={summary?.pending ?? 0}
          icon={<Clock className="h-5 w-5" />}
          accent="sky"
        />
        <StatCard
          label="In Progress"
          value={summary?.inProgress ?? 0}
          icon={<Wrench className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Resolved & Closed"
          value={summary?.resolved ?? 0}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#14532D]">Recent Complaint Activity</h2>
            <p className="text-xs text-gray-500">Your latest park maintenance submissions</p>
          </div>
          <Link to="/visitor/complaints" className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534] hover:underline">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            icon={<Trees className="h-7 w-7" />}
            title="No complaints submitted yet"
            description="Spotted a broken bench, dark pathway, water leak, or overflowing bin in a city park? Report it now."
            action={
              <Link to="/visitor/submit">
                <Button icon={<FilePlus2 className="h-4 w-4" />}>Submit Your First Complaint</Button>
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b border-green-100 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="pb-2.5 pr-4">Tracking ID</th>
                  <th className="pb-2.5 pr-4">Complaint</th>
                  <th className="pb-2.5 pr-4">Priority</th>
                  <th className="pb-2.5 pr-4">Status</th>
                  <th className="pb-2.5 pr-4">Submitted</th>
                  <th className="pb-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-50">
                {recent.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F0FDF4]/60">
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-[#166534]">{item.trackingId}</td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-gray-900">{item.title}</p>
                      <p className="text-xs text-gray-500">
                        {item.parkName} • {item.categoryName}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={item.status} compact />
                    </td>
                    <td className="py-3 pr-4 text-xs text-gray-500">{formatDate(item.submittedAt)}</td>
                    <td className="py-3 text-right">
                      <Link to={`/complaints/${item.id}`}>
                        <Button variant="outline" size="sm">
                          View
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
