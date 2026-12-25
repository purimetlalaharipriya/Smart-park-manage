import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Trees, Menu, X, ShieldCheck, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { roleDashboardPath } from '../../lib/format';
import { Button } from '../ui/Primitives';

export function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 group">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-sm transition group-hover:scale-105 ${
          inverted ? 'bg-[#22C55E] text-[#14532D]' : 'bg-[#166534] text-white'
        }`}
      >
        <Trees className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <span className={`block font-display text-lg font-extrabold tracking-tight ${inverted ? 'text-white' : 'text-[#14532D]'}`}>
          SmartPark
        </span>
        <span className={`block text-[10px] font-semibold uppercase tracking-[0.14em] ${inverted ? 'text-green-200' : 'text-[#166534]/80'}`}>
          Civic Maintenance Portal
        </span>
      </div>
    </Link>
  );
}

export function PublicLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-[#DCFCE7] text-[#14532D]' : 'text-gray-700 hover:bg-[#F0FDF4] hover:text-[#166534]'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#F0FDF4]">
      <header className="no-print sticky top-0 z-40 border-b border-green-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/parks" className={navLinkClass}>
              City Parks
            </NavLink>
            <NavLink to="/track" className={navLinkClass}>
              Track Complaint
            </NavLink>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <>
                <Button
                  size="sm"
                  icon={<LayoutDashboard className="h-4 w-4" />}
                  onClick={() => navigate(roleDashboardPath(user.role))}
                >
                  {user.role === 'ADMIN' ? 'Admin Console' : user.role === 'STAFF' ? 'Staff Portal' : 'My Dashboard'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<LogOut className="h-4 w-4" />}
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Report an Issue</Button>
                </Link>
              </>
            )}
          </div>

          <button
            className="rounded-lg p-2 text-[#166534] hover:bg-[#DCFCE7] md:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-green-100 bg-white px-4 pb-4 pt-2 md:hidden">
            <div className="flex flex-col gap-1">
              <NavLink to="/" end onClick={() => setMenuOpen(false)} className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/parks" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                City Parks
              </NavLink>
              <NavLink to="/track" onClick={() => setMenuOpen(false)} className={navLinkClass}>
                Track Complaint
              </NavLink>
              <div className="my-2 border-t border-green-100" />
              {user ? (
                <>
                  <Button
                    className="w-full"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate(roleDashboardPath(user.role));
                    }}
                  >
                    Go to Dashboard
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                      navigate('/');
                    }}
                  >
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMenuOpen(false)}>
                    <Button variant="outline" className="w-full">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)}>
                    <Button className="w-full">Create Citizen Account</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="no-print border-t border-green-900/10 bg-[#14532D] text-green-50">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <BrandLogo inverted />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-green-100/85">
              Official municipal platform for reporting park maintenance issues, coordinating field crews, verifying
              completed repairs with photo proof, and keeping public green spaces safe and welcoming for everyone.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-green-100">
              <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
              Public Service Portal • Verified Resolution Workflow
            </div>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#22C55E]">Citizen Services</h4>
            <ul className="mt-3 space-y-2 text-sm text-green-100/85">
              <li><Link to="/parks" className="hover:text-white">Browse City Parks</Link></li>
              <li><Link to="/track" className="hover:text-white">Track a Complaint</Link></li>
              <li><Link to="/register" className="hover:text-white">Register Account</Link></li>
              <li><Link to="/login" className="hover:text-white">Citizen / Staff Sign In</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#22C55E]">Department Hours</h4>
            <ul className="mt-3 space-y-2 text-sm text-green-100/85">
              <li>Online Reporting: 24 × 7</li>
              <li>Field Operations: 6:00 AM – 8:00 PM</li>
              <li>Emergency Hazards: Prioritized Immediately</li>
              <li>Municipal Parks & Recreation Dept.</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-green-200/75">
          © {new Date().getFullYear()} SmartPark — Standalone Direct-Access Portal (Browser IndexedDB Storage • No Backend Required).
        </div>
      </footer>
    </div>
  );
}
