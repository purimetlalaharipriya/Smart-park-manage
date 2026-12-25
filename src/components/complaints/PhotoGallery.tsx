import React, { useState } from 'react';
import { Columns2, SlidersHorizontal, X, Maximize2 } from 'lucide-react';
import type { ComplaintImage } from '../../types';
import { formatBytes, formatDateTime } from '../../lib/format';

export function PhotoGallerySection({
  title,
  subtitle,
  images,
  badgeClass,
}: {
  title: string;
  subtitle: string;
  images: ComplaintImage[];
  badgeClass: string;
}) {
  const [lightboxImg, setLightboxImg] = useState<ComplaintImage | null>(null);

  if (images.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-green-200 bg-[#F0FDF4]/50 p-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#14532D]">{title}</h4>
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}>0</span>
        </div>
        <p className="mt-1 text-xs text-gray-500">No photographs uploaded for this stage yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-[#14532D]">{title}</h4>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
          {images.length} photo{images.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {images.map((img) => (
          <button
            type="button"
            key={img.id}
            onClick={() => setLightboxImg(img)}
            className="group relative overflow-hidden rounded-xl border border-green-200 bg-white text-left shadow-xs transition hover:border-[#166534] hover:shadow-md cursor-pointer"
          >
            <img src={img.url} alt={img.caption || img.originalName} className="h-32 w-full object-cover transition group-hover:scale-105" />
            <div className="absolute right-2 top-2 rounded-full bg-black/55 p-1.5 text-white opacity-0 transition group-hover:opacity-100">
              <Maximize2 className="h-3.5 w-3.5" />
            </div>
            <div className="p-2">
              <p className="truncate text-xs font-medium text-gray-800">{img.caption || img.originalName}</p>
              <p className="text-[11px] text-gray-500">
                {formatBytes(img.sizeBytes)} • {img.width && img.height ? `${img.width}×${img.height}` : ''}
              </p>
            </div>
          </button>
        ))}
      </div>

      {lightboxImg && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxImg(null)}
        >
          <div className="relative max-h-[92vh] max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setLightboxImg(null)}
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={lightboxImg.url} alt={lightboxImg.originalName} className="max-h-[76vh] w-full object-contain bg-neutral-950" />
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs text-gray-600">
              <div>
                <p className="font-semibold text-[#14532D]">{lightboxImg.caption || lightboxImg.originalName}</p>
                <p>Uploaded {formatDateTime(lightboxImg.createdAt)}</p>
              </div>
              <span className="rounded-full bg-[#DCFCE7] px-2.5 py-1 font-semibold text-[#166534]">
                {lightboxImg.storageProvider === 'local_dev' ? 'Local Dev Storage' : lightboxImg.storageProvider.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function BeforeAfterCompare({
  originalImages,
  completionImages,
}: {
  originalImages: ComplaintImage[];
  completionImages: ComplaintImage[];
}) {
  const [mode, setMode] = useState<'slider' | 'side'>('slider');
  const [position, setPosition] = useState(50);

  if (originalImages.length === 0 || completionImages.length === 0) return null;
  const before = originalImages[0];
  const after = completionImages[completionImages.length - 1];

  return (
    <div className="rounded-2xl border border-green-200 bg-[#F0FDF4]/60 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-[#14532D]">Before & After Comparison</h4>
          <p className="text-xs text-gray-600">Compare the reported issue with the completed maintenance work</p>
        </div>
        <div className="inline-flex rounded-lg border border-green-200 bg-white p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setMode('slider')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition cursor-pointer ${
              mode === 'slider' ? 'bg-[#166534] text-white' : 'text-gray-600 hover:text-[#166534]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Slider
          </button>
          <button
            type="button"
            onClick={() => setMode('side')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 transition cursor-pointer ${
              mode === 'side' ? 'bg-[#166534] text-white' : 'text-gray-600 hover:text-[#166534]'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Side by Side
          </button>
        </div>
      </div>

      {mode === 'slider' ? (
        <div className="space-y-2">
          <div className="relative h-64 overflow-hidden rounded-xl border border-green-200 bg-black sm:h-80">
            <img src={after.url} alt="After maintenance" className="absolute inset-0 h-full w-full object-cover" />
            <img
              src={before.url}
              alt="Before maintenance"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
            />
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-lg"
              style={{ left: `${position}%` }}
            >
              <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[#166534] text-xs font-bold text-white shadow">
                ↔
              </div>
            </div>
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white">
              BEFORE
            </span>
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-[#166534]/90 px-2.5 py-1 text-[11px] font-semibold text-white">
              AFTER
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={position}
              onChange={(e) => setPosition(Number(e.target.value))}
              aria-label="Compare before and after photos"
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
          <p className="text-center text-xs text-gray-500">Drag the handle left or right to compare before and after</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="overflow-hidden rounded-xl border border-green-200 bg-white">
            <img src={before.url} alt="Before maintenance" className="h-56 w-full object-cover" />
            <div className="bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700">
              BEFORE — Reported {formatDateTime(before.createdAt)}
            </div>
          </div>
          <div className="overflow-hidden rounded-xl border border-green-200 bg-white">
            <img src={after.url} alt="After maintenance" className="h-56 w-full object-cover" />
            <div className="bg-[#DCFCE7] px-3 py-2 text-xs font-semibold text-[#14532D]">
              AFTER — Completed {formatDateTime(after.createdAt)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
