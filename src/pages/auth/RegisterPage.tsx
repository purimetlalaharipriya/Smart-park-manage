import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Phone, MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Primitives';
import { FieldLabel, inputClassName } from '../../components/ui/Badges';
import { BrandLogo } from '../../components/layout/PublicLayout';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setLoading(true);
    try {
      await register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        phone: form.phone,
        address: form.address,
      });
      toast.success('Account created!', 'Welcome to SmartPark. You can now submit and track complaints.');
      navigate('/visitor', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F0FDF4] lg:grid-cols-12">
      <div className="bg-civic-pattern hidden flex-col justify-between p-10 text-white lg:col-span-5 lg:flex">
        <BrandLogo inverted />
        <div>
          <h1 className="font-display text-3xl font-extrabold leading-tight">
            Join citizens helping care for our public parks.
          </h1>
          <ul className="mt-6 space-y-3 text-sm text-green-100/90">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
              Upload multiple photographs straight from your phone camera or gallery.
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
              Get unique tracking IDs (e.g., SPM-2026-00001) for every report.
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" />
              Receive in-app notifications at every repair milestone.
            </li>
          </ul>
        </div>
        <div className="flex items-center gap-2 text-xs text-green-200/80">
          <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
          Your complaint details are visible only to you and parks staff
        </div>
      </div>

      <div className="flex flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7">
        <div className="mb-6 lg:hidden">
          <BrandLogo />
        </div>
        <div className="w-full max-w-lg rounded-2xl border border-green-100 bg-white p-7 shadow-lg sm:p-8">
          <h2 className="font-display text-2xl font-bold text-[#14532D]">Create Citizen Account</h2>
          <p className="mt-1 text-sm text-gray-600">Register to submit park complaints and track resolutions.</p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <FieldLabel htmlFor="reg-name" required>
                Full Name
              </FieldLabel>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="reg-name"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Enter your full name"
                  className={`${inputClassName} pl-9`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="reg-email" required>
                  Email Address
                </FieldLabel>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className={`${inputClassName} pl-9`}
                  />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="reg-phone">Phone Number</FieldLabel>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="reg-phone"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Optional"
                    className={`${inputClassName} pl-9`}
                  />
                </div>
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="reg-address">Neighborhood / Address</FieldLabel>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="reg-address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Optional"
                  className={`${inputClassName} pl-9`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="reg-pwd" required hint="Min 8 chars, letters + digits">
                  Password
                </FieldLabel>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="reg-pwd"
                    type="password"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Create password"
                    className={`${inputClassName} pl-9`}
                  />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="reg-confirm" required>
                  Confirm Password
                </FieldLabel>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    id="reg-confirm"
                    type="password"
                    required
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    placeholder="Re-enter password"
                    className={`${inputClassName} pl-9`}
                  />
                </div>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Create Citizen Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#166534] hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
