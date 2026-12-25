import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Tag, Calendar, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { api } from '../../lib/api';
import type { ComplaintHistoryItem, ComplaintPriority, ComplaintStatus } from '../../types';
import { Button, Card } from '../../components/ui/Primitives';
import { PriorityBadge, StatusBadge } from '../../components/ui/Badges';
import { ComplaintStatusStepper, ComplaintTimeline } from '../../components/complaints/ComplaintTimeline';
import { formatDateTime } from '../../lib/format';

interface TrackedComplaint {
  id: string;
  trackingId: string;
  title: string;
  parkName: string;
  parkLocationLabel: string;
  categoryName: string;
  locationInPark: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  rejectionReason: string | null;
  submittedAt: string;
  updatedAt: string;
  canViewFull: boolean;
  history: ComplaintHistoryItem[];
}

export function TrackComplaintPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const [queryId, setQueryId] = useState(initialId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackedComplaint | null>(null);

  const performLookup = useCallback(async (idToFetch: string) => {
    const cleaned = idToFetch.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await api.get<{ complaint: TrackedComplaint }>(
        `/api/complaints/track/${encodeURIComponent(cleaned)}`
      );
      setResult(data.complaint);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to find complaint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialId) {
      performLookup(initialId);
    }
  }, [initialId, performLookup]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryId.trim().toUpperCase();
    if (!cleaned) return;
    setSearchParams({ id: cleaned });
    performLookup(cleaned);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#166534]">Public Status Lookup</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#14532D]">Track a Park Complaint</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-gray-600">
          Enter the tracking ID generated when your complaint was submitted (format:{' '}
          <span className="font-mono font-semibold text-[#166534]">SPM-2026-00001</span>).
        </p>
      </div>

      <Card className="mt-6 p-5 sm:p-6">
        <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="SPM-2026-00001"
              className="w-full rounded-xl border border-green-200 bg-[#F0FDF4] py-3 pl-10 pr-4 font-mono text-sm font-semibold uppercase tracking-wider text-[#14532D] placeholder-gray-400 focus:border-[#166534] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]/30"
            />
          </div>
          <Button type="submit" size="lg" loading={loading} icon={<Search className="h-4 w-4" />}>
            Track Status
          </Button>
        </form>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-500">
          <ShieldCheck className="h-4 w-4 text-[#166534]" />
          To protect citizen privacy, public tracking displays status and maintenance updates without personal contact details.
        </p>
      </Card>

      {error && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Complaint not found</p>
            <p className="text-xs">{error}</p>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 space-y-6 animate-fade-in-up">
          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-green-100 pb-4">
              <div>
                <p className="font-mono text-sm font-bold text-[#166534]">{result.trackingId}</p>
                <h2 className="mt-1 text-xl font-bold text-[#14532D]">{result.title}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PriorityBadge priority={result.priority} />
                <StatusBadge status={result.status} />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
                <div>
                  <p className="text-xs font-medium text-gray-500">Park & Spot</p>
                  <p className="font-semibold text-[#1F2937]">{result.parkName}</p>
                  <p className="text-xs text-gray-600">{result.locationInPark}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Tag className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
                <div>
                  <p className="text-xs font-medium text-gray-500">Category</p>
                  <p className="font-semibold text-[#1F2937]">{result.categoryName}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
                <div>
                  <p className="text-xs font-medium text-gray-500">Submitted</p>
                  <p className="font-semibold text-[#1F2937]">{formatDateTime(result.submittedAt)}</p>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <ComplaintStatusStepper status={result.status} />
            </div>

            {result.rejectionReason && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <strong>Rejection Reason:</strong> {result.rejectionReason}
              </div>
            )}

            {result.canViewFull && (
              <div className="mt-5 flex justify-end border-t border-green-100 pt-4">
                <Link to={`/complaints/${result.id}`}>
                  <Button icon={<ArrowRight className="h-4 w-4" />}>
                    Open Full Complaint & Photos
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          <Card className="p-6">
            <h3 className="mb-4 text-base font-bold text-[#14532D]">Status History & Updates</h3>
            <ComplaintTimeline
              history={result.history.map((h) => ({
                ...h,
                actorName:
                  h.actorRole === 'ADMIN'
                    ? 'Parks Administrator'
                    : h.actorRole === 'STAFF'
                    ? 'Maintenance Crew'
                    : 'Citizen Reporter',
              }))}
            />
          </Card>
        </div>
      )}
    </div>
  );
}
