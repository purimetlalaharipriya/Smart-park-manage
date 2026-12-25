import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Check, ExternalLink } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { NotificationItem } from '../../types';
import { Button, Card, EmptyState, Spinner } from '../../components/ui/Primitives';
import { useToast } from '../../context/ToastContext';

export function NotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filterUnread, setFilterUnread] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ notifications: NotificationItem[]; unreadCount: number }>(
        `/api/notifications${filterUnread ? '?unreadOnly=true' : ''}`
      );
      setItems(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch (e) {
      toast.error('Failed to load notifications', e instanceof Error ? e.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [filterUnread, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id: string) => {
    await api.patch(`/api/notifications/${id}/read`);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await api.post('/api/notifications/read-all');
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    toast.success('All notifications marked as read');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14532D]">Notifications</h1>
          <p className="text-sm text-gray-600">
            {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filterUnread ? 'secondary' : 'outline'}
            size="sm"
            onClick={() => setFilterUnread((v) => !v)}
          >
            {filterUnread ? 'Showing Unread Only' : 'Filter Unread'}
          </Button>
          {unreadCount > 0 && (
            <Button size="sm" icon={<CheckCheck className="h-4 w-4" />} onClick={markAllRead}>
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-7 w-7" />}
          title="No notifications"
          description={filterUnread ? 'You are all caught up — no unread notifications.' : 'Updates on complaints, assignments, and resolutions will appear here.'}
        />
      ) : (
        <Card className="divide-y divide-green-50 overflow-hidden">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-4 p-4 transition sm:p-5 ${
                n.isRead ? 'bg-white' : 'bg-[#DCFCE7]/35'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#22C55E]" />}
                  <h3 className="text-sm font-bold text-[#14532D]">{n.title}</h3>
                  {n.trackingId && (
                    <span className="rounded bg-green-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#166534]">
                      {n.trackingId}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-gray-700">{n.message}</p>
                <p className="mt-1.5 text-xs text-gray-400">{formatDateTime(n.createdAt)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {n.complaintId && (
                  <Link to={`/complaints/${n.complaintId}`}>
                    <Button variant="outline" size="sm" icon={<ExternalLink className="h-3.5 w-3.5" />}>
                      View
                    </Button>
                  </Link>
                )}
                {!n.isRead && (
                  <Button variant="ghost" size="sm" icon={<Check className="h-3.5 w-3.5" />} onClick={() => markRead(n.id)}>
                    Mark read
                  </Button>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
