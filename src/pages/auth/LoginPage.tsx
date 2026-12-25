import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Trees, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { roleDashboardPath } from '../../lib/format';
import { Button } from '../../components/ui/Primitives';
import { FieldLabel, inputClassName } from '../../components/ui/Badges';
import { BrandLogo } from '../../components/layout/PublicLayout';

export function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.fullName}`);
      navigate(from && from !== '/login' ? from : roleDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F0FDF4] lg:grid-cols-12">
      {/* Left civic green brand panel */}
      <div className="bg-civic-pattern hidden flex-col justify-between p-10 text-white lg:col-span-5 lg:flex">
        <BrandLogo inverted />
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-green-100">
            <Trees className="h-4 w-4 text-[#22C55E]" />
            Municipal Park Care Platform
          </span>
          <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight">
            Keeping every city park clean, lit, and safe together.
          </h1>
          <ul className="mt-6 space-y-3 text-sm text-green-100/90">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
              Citizens submit complaints with camera photos and track every update.
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
              Maintenance staff manage assigned work orders with proof photos.
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
              Administrators inspect before-and-after results before closing issues.
            </li>
          </ul>
        </div>
        <div className="flex items-center gap-2 text-xs text-green-200/80">
          <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
          Role-based security • Encrypted passwords & HTTP-only sessions
        </div>
      </div>

      {/* Right login card */}
      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7">
        <div className="mb-6 lg:hidden">
          <BrandLogo />
        </div>
        <div className="w-full max-w-md rounded-2xl border border-green-100 bg-white p-7 shadow-lg sm:p-8">
          <h2 className="font-display text-2xl font-bold text-[#14532D]">Sign in to SmartPark</h2>
          <p className="mt-1 text-sm text-gray-600">
            Use your citizen, maintenance staff, or administrator account.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <FieldLabel htmlFor="login-email" required>
                Email Address
              </FieldLabel>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`${inputClassName} pl-9`}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="login-password" required>
                Password
              </FieldLabel>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="login-password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${inputClassName} pl-9 pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#166534]"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-600">
            New citizen?{' '}
            <Link to="/register" className="font-semibold text-[#166534] hover:underline">
              Create a free account
            </Link>
          </p>

          {/* Direct-access instant role switcher for standalone browser mode */}
          <div className="mt-6 rounded-xl border border-green-200 bg-[#F0FDF4] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#14532D]">
              Direct Access — One-Click Sign In
            </p>
            <p className="mt-1 text-[11px] text-gray-600">
              Standalone browser mode stores all data &amp; photos locally in IndexedDB (no backend server required).
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { label: 'Citizen', email: 'citizen@smartpark.demo', pwd: 'Citizen@1234' },
                { label: 'Staff', email: 'staff@smartpark.demo', pwd: 'Staff@1234' },
                { label: 'Admin', email: 'admin@smartpark.demo', pwd: 'Admin@1234' },
              ].map((demo) => (
                <button
                  key={demo.label}
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    setError(null);
                    setEmail(demo.email);
                    setPassword(demo.pwd);
                    setLoading(true);
                    try {
                      const user = await login(demo.email, demo.pwd);
                      toast.success(`Signed in as ${user.fullName} (${demo.label})`);
                      navigate(roleDashboardPath(user.role), { replace: true });
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Unable to sign in.');
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="rounded-lg border border-green-300 bg-white px-3 py-2 text-xs font-semibold text-[#166534] shadow-xs transition hover:bg-[#DCFCE7] cursor-pointer disabled:opacity-50"
                >
                  Open as {demo.label}
                </button>
              ))}
            </div>
            <div className="mt-2.5 space-y-0.5 font-mono text-[10px] text-gray-500">
              <p>Citizen: citizen@smartpark.demo / Citizen@1234</p>
              <p>Staff: staff@smartpark.demo / Staff@1234</p>
              <p>Admin: admin@smartpark.demo / Admin@1234</p>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-gray-500">
            <Link to="/track" className="hover:text-[#166534] hover:underline">
              Track a complaint without signing in
            </Link>{' '}
            •{' '}
            <Link to="/" className="hover:text-[#166534] hover:underline">
              Back to Home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
