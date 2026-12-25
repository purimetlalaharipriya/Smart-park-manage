import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FilePlus2,
  ClipboardList,
  Trees,
  Users,
  HardHat,
  Tags,
  BarChart3,
  Bell,
  UserCircle,
  LogOut,
  Menu,
  X,
  Activity,
  Search,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandLogo } from './PublicLayout';
import { NotificationBell } from '../notifications/NotificationBell';
import type { UserRole } from '../../types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

function getNavItems(role: UserRole): NavItem[] {
  if (role === 'ADMIN') {
    return [
      { to: '/admin', label: 'Overview', icon: <LayoutDashboard className="h-4.5 w-4.5" />, end: true },
      { to: '/admin/complaints', label: 'Complaints', icon: <ClipboardList className="h-4.5 w-4.5" /> },
      { to: '/admin/parks', label: 'Parks', icon: <Trees className="h-4.5 w-4.5" /> },
      { to: '/admin/staff', label: 'Maintenance Staff', icon: <HardHat className="h-4.5 w-4.5" /> },
      { to: '/admin/visitors', label: 'Visitors', icon: <Users className="h-4.5 w-4.5" /> },
      { to: '/admin/categories', label: 'Categories', icon: <Tags className="h-4.5 w-4.5" /> },
      { to: '/admin/reports', label: 'Reports & Analytics', icon: <BarChart3 className="h-4.5 w-4.5" /> },
      { to: '/admin/activity', label: 'Activity & Alerts', icon: <Activity className="h-4.5 w-4.5" /> },
      { to: '/notifications', label: 'Notifications', icon: <Bell className="h-4.5 w-4.5" /> },
      { to: '/profile', label: 'Profile', icon: <UserCircle className="h-4.5 w-4.5" /> },
    ];
  }
  if (role === 'STAFF') {
    return [
      { to: '/staff', label: 'Dashboard', icon: <LayoutDashboard className="h-4.5 w-4.5" />, end: true },
      { to: '/staff/tasks', label: 'Assigned Tasks', icon: <ClipboardList className="h-4.5 w-4.5" /> },
      { to: '/parks', label: 'City Parks', icon: <Trees className="h-4.5 w-4.5" /> },
      { to: '/notifications', label: 'Notifications', icon: <Bell className="h-4.5 w-4.5" /> },
      { to: '/profile', label: 'Profile', icon: <UserCircle className="h-4.5 w-4.5" /> },
    ];
  }
  return [
    { to: '/visitor', label: 'Dashboard', icon: <LayoutDashboard className="h-4.5 w-4.5" />, end: true },
    { to: '/visitor/submit', label: 'Submit Complaint', icon: <FilePlus2 className="h-4.5 w-4.5" /> },
    { to: '/visitor/complaints', label: 'My Complaints', icon: <ClipboardList className="h-4.5 w-4.5" /> },
    { to: '/parks', label: 'Browse Parks', icon: <Trees className="h-4.5 w-4.5" /> },
    { to: '/track', label: 'Track by ID', icon: <Search className="h-4.5 w-4.5" /> },
    { to: '/notifications', label: 'Notifications', icon: <Bell className="h-4.5 w-4.5" /> },
    { to: '/profile', label: 'Profile', icon: <UserCircle className="h-4.5 w-4.5" /> },
  ];
}

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;
  const navItems = getNavItems(user.role);

  const roleLabel =
    user.role === 'ADMIN'
      ? 'Administrator'
      : user.role === 'STAFF'
      ? 'Maintenance Staff'
      : 'Citizen / Visitor';

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-[#22C55E] text-[#14532D] font-semibold shadow-sm'
        : 'text-green-100 hover:bg-white/10 hover:text-white'
    }`;

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#14532D] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <BrandLogo inverted />
        <button
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-green-200 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-3 mt-4 rounded-xl bg-white/10 px-3.5 py-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#22C55E]">{roleLabel}</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-white">{user.fullName}</p>
        <p className="truncate text-xs text-green-200/80">{user.email}</p>
      </div>

      <nav className="mt-4 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={linkClass}
            onClick={() => setSidebarOpen(false)}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-green-100 transition hover:bg-red-500/20 hover:text-red-100 cursor-pointer"
        >
          <LogOut className="h-4.5 w-4.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F0FDF4]">
      {/* Desktop fixed sidebar */}
      <aside className="no-print hidden w-64 shrink-0 lg:fixed lg:inset-y-0 lg:flex lg:flex-col">
        {SidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[82vw]">{SidebarContent}</div>
          <div className="flex-1 bg-black/50 backdrop-blur-[1px]" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-green-100 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[#166534] hover:bg-[#DCFCE7] lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#166534]/80">
                SmartPark {roleLabel} Workspace
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell notificationsPath="/notifications" />
            <NavLink
              to="/profile"
              className="flex items-center gap-2 rounded-xl border border-green-100 bg-[#F0FDF4] px-3 py-1.5 text-sm font-medium text-[#14532D] transition hover:bg-[#DCFCE7]"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#166534] text-xs font-bold text-white">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
              <span className="hidden max-w-[140px] truncate sm:inline">{user.fullName}</span>
            </NavLink>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
