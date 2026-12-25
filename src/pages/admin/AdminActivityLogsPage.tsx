import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Send, RotateCcw } from 'lucide-react';
import { api, resetDemoDatabase } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../lib/format';
import { Button, Card, Spinner } from '../../components/ui/Primitives';
import { FieldLabel, inputClassName } from '../../components/ui/Badges';

interface ActivityLogItem {
  id: string;
  actorName: string;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
}

export function AdminActivityLogsPage() {
  const toast = useToast();
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [broadcast, setBroadcast] = useState({
    audience: 'ALL' as 'ALL' | 'VISITORS' | 'STAFF',
    title: '',
    message: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ logs: ActivityLogItem[] }>('/api/admin/activity-logs?limit=100');
      setLogs(data.logs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.post<{ recipientCount: number }>('/api/admin/notifications/broadcast', broadcast);
      toast.success('Notification sent', `Delivered to ${res.recipientCount} recipient(s).`);
      setBroadcast({ audience: 'ALL', title: '', message: '' });
      await load();
    } catch (err) {
      toast.error('Failed to send', err instanceof Error ? err.message : undefined);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14532D]">Activity Logs & Announcements</h1>
          <p className="text-sm text-gray-600">Send department notifications and audit all actions performed in SmartPark.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          icon={<RotateCcw className="h-4 w-4" />}
          onClick={async () => {
            if (!window.confirm('Reset all local browser data back to the initial starter parks, staff, and sample complaints?')) return;
            await resetDemoDatabase();
            window.location.hash = '#/login';
            window.location.reload();
          }}
        >
          Reset Local Demo Data
        </Button>
      </div>

      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2 text-[#14532D]">
          <Send className="h-5 w-5 text-[#166534]" />
          <h2 className="text-base font-bold">Send Broadcast Notification</h2>
        </div>
        <form onSubmit={sendBroadcast} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <FieldLabel required>Audience</FieldLabel>
            <select
              value={broadcast.audience}
              onChange={(e) =>
                setBroadcast({ ...broadcast, audience: e.target.value as 'ALL' | 'VISITORS' | 'STAFF' })
              }
              className={inputClassName}
            >
              <option value="ALL">All Active Users</option>
              <option value="VISITORS">All Citizens / Visitors</option>
              <option value="STAFF">All Maintenance Staff</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <FieldLabel required>Title</FieldLabel>
            <input
              required
              minLength={3}
              value={broadcast.title}
              onChange={(e) => setBroadcast({ ...broadcast, title: e.target.value })}
              placeholder="e.g., Scheduled Park Maintenance Notice"
              className={inputClassName}
            />
          </div>
          <div className="sm:col-span-3">
            <FieldLabel required>Message</FieldLabel>
            <textarea
              required
              minLength={5}
              rows={2}
              value={broadcast.message}
              onChange={(e) => setBroadcast({ ...broadcast, message: e.target.value })}
              placeholder="Enter notification message..."
              className={inputClassName}
            />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <Button type="submit" loading={sending} icon={<Send className="h-4 w-4" />}>
              Send Notification
            </Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-green-100 bg-[#F0FDF4] px-6 py-3.5">
          <Activity className="h-4.5 w-4.5 text-[#166534]" />
          <h2 className="text-sm font-bold text-[#14532D]">System Audit Trail</h2>
        </div>
        {loading ? (
          <Spinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-green-100 text-xs font-semibold uppercase text-gray-500">
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-50">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F0FDF4]/60">
                    <td className="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                    <td className="px-4 py-2.5 text-xs">
                      <span className="font-semibold text-[#14532D]">{l.actorName}</span>{' '}
                      {l.actorRole && <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-[#166534]">{l.actorRole}</span>}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-gray-800">{l.action}</td>
                    <td className="px-4 py-2.5 text-xs text-gray-600">{l.details || '—'}</td>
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
