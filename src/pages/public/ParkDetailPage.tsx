import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, Clock, MapPin, Maximize2, Trees, CheckCircle2, Wrench } from 'lucide-react';
import { api } from '../../lib/api';
import type { Park } from '../../types';
import { Button, Card, Spinner } from '../../components/ui/Primitives';
import { PriorityBadge, StatusBadge } from '../../components/ui/Badges';
import { formatDate } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';

export function ParkDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [park, setPark] = useState<Park | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<{ park: Park }>(`/api/parks/${encodeURIComponent(id)}`)
      .then((d) => {
        setPark(d.park);
        setActivePhotoIdx(0);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Park not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner label="Loading park details..." />;
  if (error || !park) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-bold text-[#14532D]">{error || 'Park not found'}</p>
        <Link to="/parks" className="mt-4 inline-block">
          <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" />}>
            Back to City Parks
          </Button>
        </Link>
      </div>
    );
  }

  const facilities = park.facilities
    ? park.facilities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/parks"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#166534] hover:text-[#14532D]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to City Parks
      </Link>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Photos + Description */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="overflow-hidden">
            <div className="relative h-64 bg-gradient-to-br from-[#14532D] via-[#166534] to-[#22C55E] sm:h-96">
              {park.images.length > 0 ? (
                <img
                  src={park.images[activePhotoIdx]?.url || park.images[0].url}
                  alt={park.images[activePhotoIdx]?.caption || park.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-white">
                  <Trees className="h-16 w-16 text-[#DCFCE7]" />
                  <p className="mt-3 text-sm font-medium text-green-100">Official Park photographs will appear here</p>
                </div>
              )}
              <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#14532D] shadow">
                {park.locationLabel}
              </span>
            </div>

            {park.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto border-t border-green-100 bg-[#F0FDF4] p-3">
                {park.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition cursor-pointer ${
                      idx === activePhotoIdx ? 'border-[#166534] ring-2 ring-[#22C55E]/40' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt={img.caption || img.originalName} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="p-6">
              <h1 className="font-display text-2xl font-bold text-[#14532D] sm:text-3xl">{park.name}</h1>
              <p className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                <MapPin className="h-4 w-4 text-[#166534]" />
                {park.address}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-gray-700">{park.description}</p>

              {facilities.length > 0 && (
                <div className="mt-6">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#166534]">Park Facilities</h2>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {facilities.map((fac) => (
                      <span
                        key={fac}
                        className="rounded-full border border-green-200 bg-[#DCFCE7]/70 px-3 py-1 text-xs font-medium text-[#14532D]"
                      >
                        {fac}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Maintenance History */}
          <Card className="p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#14532D]">Recent Maintenance History</h2>
                <p className="text-xs text-gray-500">Public log of reported and completed park care work</p>
              </div>
              <Wrench className="h-5 w-5 text-[#166534]" />
            </div>

            {!park.maintenanceHistory || park.maintenanceHistory.length === 0 ? (
              <p className="mt-5 rounded-xl bg-[#F0FDF4] p-5 text-center text-sm text-gray-600">
                No maintenance issues have been reported for this park yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-green-100 text-xs font-semibold uppercase tracking-wide text-gray-500">
                      <th className="pb-2.5 pr-4">Tracking ID</th>
                      <th className="pb-2.5 pr-4">Issue</th>
                      <th className="pb-2.5 pr-4">Priority</th>
                      <th className="pb-2.5 pr-4">Status</th>
                      <th className="pb-2.5">Reported</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-green-50">
                    {park.maintenanceHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F0FDF4]/60">
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-[#166534]">
                          <Link to={`/track?id=${item.trackingId}`} className="hover:underline">
                            {item.trackingId}
                          </Link>
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-gray-900">{item.title}</p>
                          <p className="text-xs text-gray-500">
                            {item.categoryName} • {item.locationInPark}
                          </p>
                        </td>
                        <td className="py-3 pr-4">
                          <PriorityBadge priority={item.priority} />
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge status={item.status} compact />
                        </td>
                        <td className="py-3 text-xs text-gray-500">{formatDate(item.submittedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-5 lg:col-span-4">
          <Card className="p-6">
            <h2 className="text-base font-bold text-[#14532D]">Park Quick Facts</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3 border-b border-green-50 pb-2.5">
                <dt className="flex items-center gap-1.5 text-gray-500">
                  <Clock className="h-4 w-4 text-[#166534]" /> Hours
                </dt>
                <dd className="text-right font-medium text-[#1F2937]">{park.openingHours || 'Open Daily'}</dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-b border-green-50 pb-2.5">
                <dt className="flex items-center gap-1.5 text-gray-500">
                  <Maximize2 className="h-4 w-4 text-[#166534]" /> Area
                </dt>
                <dd className="text-right font-medium text-[#1F2937]">
                  {park.areaAcres ? `${park.areaAcres} acres` : '—'}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3 border-b border-green-50 pb-2.5">
                <dt className="flex items-center gap-1.5 text-gray-500">
                  <Wrench className="h-4 w-4 text-amber-600" /> Active Issues
                </dt>
                <dd className="font-bold text-amber-700">{park.stats?.openComplaints ?? 0}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-gray-500">
                  <CheckCircle2 className="h-4 w-4 text-[#166534]" /> Resolved Issues
                </dt>
                <dd className="font-bold text-[#166534]">{park.stats?.resolvedComplaints ?? 0}</dd>
              </div>
            </dl>

            <div className="mt-6 rounded-xl bg-[#DCFCE7]/60 p-4">
              <p className="text-sm font-bold text-[#14532D]">Noticed something needing repair?</p>
              <p className="mt-1 text-xs text-gray-700">
                Report broken lights, benches, waste, leakage, or safety hazards with photo proof.
              </p>
              <Button
                className="mt-3 w-full"
                icon={<Camera className="h-4 w-4" />}
                onClick={() =>
                  navigate(user ? `/visitor/submit?parkId=${encodeURIComponent(park.id)}` : '/login')
                }
              >
                Report Issue in This Park
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
