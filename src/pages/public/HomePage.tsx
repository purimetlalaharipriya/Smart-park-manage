import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  Search,
  ShieldCheck,
  Trees,
  Wrench,
  ArrowRight,
  Clock,
  Lightbulb,
  Trash2,
  Droplets,
  Armchair,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { Park, Category } from '../../types';
import { Button, Card } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { roleDashboardPath } from '../../lib/format';

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [trackingId, setTrackingId] = useState('');
  const [parks, setParks] = useState<Park[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    api.get<{ parks: Park[] }>('/api/parks').then((d) => setParks(d.parks.slice(0, 3))).catch(() => undefined);
    api.get<{ categories: Category[] }>('/api/categories').then((d) => setCategories(d.categories)).catch(() => undefined);
  }, []);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackingId.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track?id=${encodeURIComponent(cleaned)}`);
  };

  return (
    <div>
      {/* Civic Hero Section */}
      <section className="bg-civic-pattern relative overflow-hidden text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <div className="lg:col-span-7 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-green-100 backdrop-blur">
              <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
              Official Municipal Park Care & Maintenance Portal
            </div>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Report Park Issues.
              <span className="block text-[#86EFAC]">Track Verified Repairs.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-green-50/90 sm:text-lg">
              Help keep our city parks clean, safe, and thriving. Capture photos directly from your mobile camera,
              receive an instant tracking ID, and follow every step until an administrator verifies the completed work.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Button
                size="lg"
                variant="secondary"
                icon={<Camera className="h-5 w-5" />}
                onClick={() => navigate(user ? (user.role === 'VISITOR' ? '/visitor/submit' : roleDashboardPath(user.role)) : '/register')}
              >
                Submit a Complaint
              </Button>
              <Link to="/parks">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                  icon={<Trees className="h-5 w-5" />}
                >
                  Explore City Parks
                </Button>
              </Link>
            </div>

            <div className="mt-8 grid max-w-xl grid-cols-3 gap-4 border-t border-white/15 pt-6 text-left">
              <div>
                <p className="font-display text-2xl font-bold text-[#86EFAC]">{parks.length || '—'}</p>
                <p className="text-xs text-green-100/80">Managed Parks</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#86EFAC]">{categories.length || 10}</p>
                <p className="text-xs text-green-100/80">Issue Categories</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#86EFAC]">100%</p>
                <p className="text-xs text-green-100/80">Photo Verified</p>
              </div>
            </div>
          </div>

          {/* Quick Complaint Tracking Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/20 bg-white p-6 text-[#1F2937] shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
                  <Search className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#14532D]">Track Complaint Status</h2>
                  <p className="text-xs text-gray-500">Enter your unique SmartPark tracking ID</p>
                </div>
              </div>

              <form onSubmit={handleTrack} className="mt-5 space-y-3">
                <input
                  type="text"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  placeholder="e.g., SPM-2026-00001"
                  className="w-full rounded-xl border border-green-200 bg-[#F0FDF4] px-4 py-3 text-sm font-semibold uppercase tracking-wide text-[#14532D] placeholder-gray-400 focus:border-[#166534] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]/30"
                />
                <Button type="submit" className="w-full" size="lg" icon={<ArrowRight className="h-4 w-4" />}>
                  Check Live Status
                </Button>
                <p className="text-center text-[11px] text-gray-500">
                  Try sample ID:{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/track?id=SPM-2026-00001')}
                    className="font-mono font-semibold text-[#166534] hover:underline cursor-pointer"
                  >
                    SPM-2026-00001
                  </button>
                  {' '}•{' '}
                  <Link to="/login" className="font-semibold text-[#166534] hover:underline">
                    Direct Role Sign-In
                  </Link>
                </p>
              </form>

              <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-green-100 pt-4 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#166534]" />
                  <span>Full status timeline</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#166534]" />
                  <span>Privacy protected</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-[#166534]" />
                  <span>Lighting & safety</span>
                </div>
                <div className="flex items-center gap-2">
                  <Droplets className="h-4 w-4 text-[#166534]" />
                  <span>Water & drainage</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How the Verified Workflow Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#166534]">Transparent Civic Workflow</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#14532D]">How SmartPark Resolves Issues</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-gray-600">
            Every complaint moves through a strictly audited, photo-documented workflow — field staff cannot close a
            ticket until an administrator verifies completion.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              title: 'Report with Photos',
              desc: 'Select a park, pinpoint the location, and snap live photos using your mobile camera or gallery.',
              icon: <Camera className="h-6 w-6" />,
            },
            {
              step: '02',
              title: 'Admin Review & Assign',
              desc: 'Department administrators review severity, assign priority, and dispatch the right maintenance crew.',
              icon: <ClipboardCheck className="h-6 w-6" />,
            },
            {
              step: '03',
              title: 'Field Maintenance',
              desc: 'Staff accept tasks, upload in-progress photographs, and submit completion reports with proof.',
              icon: <Wrench className="h-6 w-6" />,
            },
            {
              step: '04',
              title: 'Verified & Closed',
              desc: 'Administrators inspect before-and-after photos to approve closure or request rework if needed.',
              icon: <CheckCircle2 className="h-6 w-6" />,
            },
          ].map((item) => (
            <Card key={item.step} className="p-6 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#166534]">
                  {item.icon}
                </div>
                <span className="font-display text-2xl font-extrabold text-green-200">{item.step}</span>
              </div>
              <h3 className="mt-4 text-base font-bold text-[#14532D]">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Featured Parks */}
      <section className="border-y border-green-100 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#166534]">Public Green Spaces</p>
              <h2 className="mt-1 font-display text-3xl font-bold text-[#14532D]">Parks Under Active Care</h2>
            </div>
            <Link to="/parks" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:text-[#14532D]">
              View all parks <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {parks.map((park) => (
              <Link
                key={park.id}
                to={`/parks/${park.slug}`}
                className="group overflow-hidden rounded-2xl border border-green-100 bg-[#F0FDF4]/50 shadow-sm transition hover:border-green-300 hover:shadow-md"
              >
                <div className="relative h-44 overflow-hidden bg-gradient-to-br from-[#14532D] via-[#166534] to-[#22C55E]">
                  {park.coverImageUrl ? (
                    <img
                      src={park.coverImageUrl}
                      alt={park.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-white/90">
                      <Trees className="h-12 w-12 text-[#DCFCE7]" />
                      <span className="mt-2 text-xs font-semibold uppercase tracking-wider text-green-100">
                        {park.locationLabel}
                      </span>
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#14532D] shadow-sm">
                    {park.locationLabel}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-bold text-[#14532D] group-hover:text-[#166534]">{park.name}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                    <MapPin className="h-3.5 w-3.5 text-[#166534]" />
                    {park.address}
                  </p>
                  <p className="mt-2.5 line-clamp-2 text-sm text-gray-600">{park.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-green-100 pt-3 text-xs font-medium text-[#166534]">
                    <span>{park.openComplaints ?? 0} active issue{(park.openComplaints ?? 0) === 1 ? '' : 's'}</span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      View Details <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#166534]">What You Can Report</p>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#14532D]">10 Maintenance Categories</h2>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-xl border border-green-100 bg-white p-4 shadow-xs transition hover:border-green-300"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#166534]">
                {cat.slug.includes('waste') ? (
                  <Trash2 className="h-4.5 w-4.5" />
                ) : cat.slug.includes('light') ? (
                  <Lightbulb className="h-4.5 w-4.5" />
                ) : cat.slug.includes('bench') ? (
                  <Armchair className="h-4.5 w-4.5" />
                ) : cat.slug.includes('water') || cat.slug.includes('drain') ? (
                  <Droplets className="h-4.5 w-4.5" />
                ) : (
                  <Trees className="h-4.5 w-4.5" />
                )}
              </div>
              <p className="mt-3 text-sm font-semibold text-[#14532D]">{cat.name}</p>
              {cat.description && <p className="mt-1 line-clamp-2 text-xs text-gray-500">{cat.description}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
