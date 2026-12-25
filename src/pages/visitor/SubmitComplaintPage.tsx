import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Send, Copy, ArrowRight, FilePlus2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { Category, ComplaintPriority, Park } from '../../types';
import { Button, Card, Spinner } from '../../components/ui/Primitives';
import { FieldLabel, inputClassName } from '../../components/ui/Badges';
import { PhotoUploader, type SelectedPhoto } from '../../components/complaints/PhotoUploader';

export function SubmitComplaintPage() {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [parks, setParks] = useState<Park[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const [form, setForm] = useState({
    parkId: searchParams.get('parkId') || '',
    categoryId: '',
    title: '',
    description: '',
    locationInPark: '',
    priority: 'MEDIUM' as ComplaintPriority,
  });
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ id: string; trackingId: string } | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<{ parks: Park[] }>('/api/parks'),
      api.get<{ categories: Category[] }>('/api/categories'),
    ])
      .then(([p, c]) => {
        setParks(p.parks);
        setCategories(c.categories);
        setForm((prev) => ({
          ...prev,
          parkId: prev.parkId || p.parks[0]?.id || '',
          categoryId: prev.categoryId || c.categories[0]?.id || '',
        }));
      })
      .finally(() => setLoadingOptions(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('parkId', form.parkId);
      fd.append('categoryId', form.categoryId);
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('locationInPark', form.locationInPark);
      fd.append('priority', form.priority);
      for (const p of photos) {
        fd.append('images', p.file);
      }

      const data = await api.post<{ complaint: { id: string; trackingId: string }; trackingId: string }>(
        '/api/complaints',
        fd
      );
      setCreated({ id: data.complaint.id, trackingId: data.trackingId });
      toast.success('Complaint submitted!', `Tracking ID: ${data.trackingId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit complaint.';
      setError(msg);
      toast.error('Submission failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingOptions) return <Spinner label="Loading parks and categories..." />;

  if (created) {
    return (
      <div className="mx-auto max-w-2xl py-6 animate-fade-in-up">
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#DCFCE7] text-[#166534]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-[#14532D]">
            Complaint Submitted Successfully
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Your report has been logged and the Parks Administration team has been notified. Save your tracking ID:
          </p>

          <div className="mx-auto mt-5 flex max-w-xs items-center justify-between gap-3 rounded-xl border-2 border-[#22C55E] bg-[#F0FDF4] px-5 py-3">
            <span className="font-mono text-xl font-extrabold tracking-wider text-[#14532D]">
              {created.trackingId}
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(created.trackingId);
                toast.success('Tracking ID copied');
              }}
              className="rounded-lg p-1.5 text-[#166534] hover:bg-[#DCFCE7] cursor-pointer"
              aria-label="Copy tracking ID"
            >
              <Copy className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to={`/complaints/${created.id}`}>
              <Button icon={<ArrowRight className="h-4 w-4" />}>View Complaint Details</Button>
            </Link>
            <Button
              variant="outline"
              icon={<FilePlus2 className="h-4 w-4" />}
              onClick={() => {
                setCreated(null);
                setPhotos([]);
                setForm((prev) => ({
                  ...prev,
                  title: '',
                  description: '',
                  locationInPark: '',
                  priority: 'MEDIUM',
                }));
              }}
            >
              Report Another Issue
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14532D]">Submit Maintenance Complaint</h1>
        <p className="text-sm text-gray-600">
          Describe the park issue and attach photographs using your mobile camera or device gallery.
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="c-park" required>
                Park Name
              </FieldLabel>
              <select
                id="c-park"
                required
                value={form.parkId}
                onChange={(e) => setForm({ ...form, parkId: e.target.value })}
                className={inputClassName}
              >
                <option value="">Select a city park</option>
                {parks.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.locationLabel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor="c-cat" required>
                Complaint Category
              </FieldLabel>
              <select
                id="c-cat"
                required
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className={inputClassName}
              >
                <option value="">Select a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="c-title" required hint="Short clear summary">
              Complaint Title
            </FieldLabel>
            <input
              id="c-title"
              required
              minLength={5}
              maxLength={160}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Broken street light near north jogging loop"
              className={inputClassName}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="c-loc" required hint="Landmark, gate, pole #">
                Specific Location Inside Park
              </FieldLabel>
              <input
                id="c-loc"
                required
                minLength={3}
                maxLength={200}
                value={form.locationInPark}
                onChange={(e) => setForm({ ...form, locationInPark: e.target.value })}
                placeholder="e.g., Opposite Gate 2 benches, beside duck pond"
                className={inputClassName}
              />
            </div>
            <div>
              <FieldLabel htmlFor="c-priority" required>
                Priority Level
              </FieldLabel>
              <select
                id="c-priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as ComplaintPriority })}
                className={inputClassName}
              >
                <option value="LOW">Low — Minor cosmetic issue</option>
                <option value="MEDIUM">Medium — Needs routine repair</option>
                <option value="HIGH">High — Disrupts park use / recurring</option>
                <option value="CRITICAL">Critical — Immediate safety hazard</option>
              </select>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="c-desc" required hint="At least 15 characters">
              Detailed Description
            </FieldLabel>
            <textarea
              id="c-desc"
              rows={4}
              required
              minLength={15}
              maxLength={3000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe what is damaged, how severe it is, and any safety risks for visitors..."
              className={inputClassName}
            />
          </div>

          <div className="rounded-xl border border-green-100 bg-[#F0FDF4]/50 p-4">
            <PhotoUploader
              photos={photos}
              onChange={setPhotos}
              label="Complaint Photographs (Camera or Gallery)"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-green-100 pt-5">
            <p className="text-xs text-gray-500">
              Submission Date: <strong>{new Date().toLocaleDateString('en-IN')}</strong> • Unique tracking ID generated automatically
            </p>
            <Button type="submit" size="lg" loading={submitting} icon={<Send className="h-4 w-4" />}>
              Submit Complaint
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
