import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import type { NotificationItem } from '../../types';
import { useAuth } from '../../context/AuthContext';

export function NotificationBell({ notificationsPath }: { notificationsPath: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  const loadUnread = useCallback(async () => {
    if (!user) return;
    try {
      const data = await api.get<{ unreadCount: number }>('/api/notifications/unread-count');
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore background poll failures
    }
  }, [user]);

  const loadList = useCallback(async () => {
    if (!user) return;
    try {
      const data = await api.get<{ notifications: NotificationItem[]; unreadCount: number }>('/api/notifications');
      setItems(data.notifications.slice(0, 6));
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    loadUnread();
    const timer = setInterval(loadUnread, 30_000);
    return () => clearInterval(timer);
  }, [loadUnread]);

  useEffect(() => {
    if (open) loadList();
  }, [open, loadList]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const markAllRead = async () => {
    await api.post('/api/notifications/read-all').catch(() => undefined);
    setUnreadCount(0);
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-green-100 bg-white text-[#166534] transition hover:bg-[#DCFCE7]/60 cursor-pointer"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="animate-fade-in-up absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-green-200 bg-white shadow-xl sm:w-96 z-40">
          <div className="flex items-center justify-between border-b border-green-100 bg-[#F0FDF4] px-4 py-3">
            <div>
              <h3 className="text-sm font-bold text-[#14532D]">Notifications</h3>
              <p className="text-xs text-gray-500">{unreadCount} unread</p>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7] cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 divide-y divide-green-50 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-gray-500">No notifications yet.</p>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 transition hover:bg-[#F0FDF4]/60 ${n.isRead ? 'bg-white' : 'bg-green-50/60'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#14532D]">{n.title}</p>
                    {!n.isRead && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#22C55E]" />}
                  </div>
                  <p className="mt-0.5 text-xs text-gray-600 line-clamp-2">{n.message}</p>
                  <p className="mt-1 text-[10px] text-gray-400">{formatDateTime(n.createdAt)}</p>
                </div>
              ))
            )}
          </div>
          <Link
            to={notificationsPath}
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1.5 border-t border-green-100 bg-white px-4 py-2.5 text-xs font-semibold text-[#166534] hover:bg-[#F0FDF4]"
          >
            View all notifications <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
