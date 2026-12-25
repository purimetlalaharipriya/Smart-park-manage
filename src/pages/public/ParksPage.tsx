import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, Trees, Clock, ArrowRight, Maximize2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { Park } from '../../types';
import { EmptyState, Spinner } from '../../components/ui/Primitives';
import { inputClassName } from '../../components/ui/Badges';

export function ParksPage() {
  const [parks, setParks] = useState<Park[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      api
        .get<{ parks: Park[] }>(`/api/parks${q}`)
        .then((d) => setParks(d.parks))
        .catch(() => setParks([]))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#166534]">Municipal Directory</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#14532D]">City Parks & Green Spaces</h1>
          <p className="mt-1 text-sm text-gray-600">
            Browse park details, opening hours, photographs, and active maintenance records.
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search parks by name, zone, or facility..."
            className={`${inputClassName} pl-9`}
          />
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <Spinner label="Loading city parks..." />
        ) : parks.length === 0 ? (
          <EmptyState
            icon={<Trees className="h-7 w-7" />}
            title="No parks found"
            description="Try adjusting your search keywords or check back later for newly added parks."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {parks.map((park) => (
              <Link
                key={park.id}
                to={`/parks/${park.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-green-100 bg-white shadow-sm transition hover:border-green-300 hover:shadow-md"
              >
                <div className="relative h-48 overflow-hidden bg-gradient-to-br from-[#14532D] via-[#166534] to-[#22C55E]">
                  {park.coverImageUrl ? (
                    <img
                      src={park.coverImageUrl}
                      alt={park.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-white">
                      <Trees className="h-12 w-12 text-[#DCFCE7]" />
                      <span className="mt-2 text-xs font-medium text-green-100">Municipal Green Space</span>
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#14532D] shadow-sm">
                    {park.locationLabel}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-lg font-bold text-[#14532D] group-hover:text-[#166534]">{park.name}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#166534]" />
                    <span className="truncate">{park.address}</span>
                  </p>
                  <p className="mt-3 line-clamp-2 flex-1 text-sm text-gray-600">{park.description}</p>

                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    {park.openingHours && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-[#166534]" />
                        {park.openingHours}
                      </span>
                    )}
                    {park.areaAcres && (
                      <span className="inline-flex items-center gap-1">
                        <Maximize2 className="h-3.5 w-3.5 text-[#166534]" />
                        {park.areaAcres} acres
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-green-100 pt-3 text-xs">
                    <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 font-semibold text-[#14532D]">
                      {park.openComplaints ?? 0} open • {park.totalComplaints ?? 0} total
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#166534]">
                      Details <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
