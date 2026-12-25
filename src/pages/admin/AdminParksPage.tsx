import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Trees, ImagePlus, ExternalLink, MapPin } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { Park } from '../../types';
import { Button, Card, Modal, Spinner } from '../../components/ui/Primitives';
import { FieldLabel, inputClassName } from '../../components/ui/Badges';
import { PhotoUploader, type SelectedPhoto } from '../../components/complaints/PhotoUploader';

const emptyParkForm = {
  name: '',
  description: '',
  address: '',
  locationLabel: '',
  areaAcres: '',
  openingHours: '5:30 AM – 9:00 PM Daily',
  facilities: '',
  isActive: true,
};

export function AdminParksPage() {
  const toast = useToast();
  const [parks, setParks] = useState<Park[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Park | null>(null);
  const [form, setForm] = useState(emptyParkForm);
  const [saving, setSaving] = useState(false);

  const [photoModalPark, setPhotoModalPark] = useState<Park | null>(null);
  const [newPhotos, setNewPhotos] = useState<SelectedPhoto[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ parks: Park[] }>('/api/parks?includeInactive=true');
      setParks(data.parks);
      if (photoModalPark) {
        const refreshed = data.parks.find((p) => p.id === photoModalPark.id);
        if (refreshed) setPhotoModalPark(refreshed);
      }
    } finally {
      setLoading(false);
    }
  }, [photoModalPark]);

  useEffect(() => {
    api
      .get<{ parks: Park[] }>('/api/parks?includeInactive=true')
      .then((d) => setParks(d.parks))
      .finally(() => setLoading(false));
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyParkForm);
    setModalOpen(true);
  };

  const openEdit = (park: Park) => {
    setEditing(park);
    setForm({
      name: park.name,
      description: park.description,
      address: park.address,
      locationLabel: park.locationLabel,
      areaAcres: park.areaAcres ? String(park.areaAcres) : '',
      openingHours: park.openingHours || '',
      facilities: park.facilities || '',
      isActive: park.isActive,
    });
    setModalOpen(true);
  };

  const savePark = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        address: form.address,
        locationLabel: form.locationLabel,
        areaAcres: form.areaAcres ? Number.parseFloat(form.areaAcres) : null,
        openingHours: form.openingHours,
        facilities: form.facilities,
        isActive: form.isActive,
      };
      if (editing) {
        await api.patch(`/api/parks/${editing.id}`, payload);
        toast.success('Park updated');
      } else {
        await api.post('/api/parks', payload);
        toast.success('New park added');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const deletePark = async (park: Park) => {
    if (!window.confirm(`Delete "${park.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/parks/${park.id}`);
      toast.success('Park deleted');
      await load();
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined);
    }
  };

  const uploadParkPhotos = async () => {
    if (!photoModalPark || newPhotos.length === 0) return;
    setUploadingPhotos(true);
    try {
      const fd = new FormData();
      for (const p of newPhotos) fd.append('images', p.file);
      await api.post(`/api/parks/${photoModalPark.id}/images`, fd);
      setNewPhotos([]);
      toast.success('Park photographs uploaded');
      const data = await api.get<{ parks: Park[] }>('/api/parks?includeInactive=true');
      setParks(data.parks);
      setPhotoModalPark(data.parks.find((p) => p.id === photoModalPark.id) || null);
    } catch (err) {
      toast.error('Upload failed', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingPhotos(false);
    }
  };

  const deleteParkPhoto = async (parkId: string, imageId: string) => {
    try {
      await api.delete(`/api/parks/${parkId}/images/${imageId}`);
      toast.success('Photo removed');
      const data = await api.get<{ parks: Park[] }>('/api/parks?includeInactive=true');
      setParks(data.parks);
      setPhotoModalPark(data.parks.find((p) => p.id === parkId) || null);
    } catch (err) {
      toast.error('Failed to remove photo', err instanceof Error ? err.message : undefined);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14532D]">Park Management</h1>
          <p className="text-sm text-gray-600">Add, edit, or archive city parks and manage park photographs.</p>
        </div>
        <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Add New Park
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {parks.map((park) => (
          <Card key={park.id} className="flex flex-col overflow-hidden">
            <div className="relative h-40 bg-gradient-to-br from-[#14532D] to-[#22C55E]">
              {park.coverImageUrl ? (
                <img src={park.coverImageUrl} alt={park.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-white/85">
                  <Trees className="h-12 w-12" />
                </div>
              )}
              <span
                className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow ${
                  park.isActive ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-gray-200 text-gray-700'
                }`}
              >
                {park.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="text-base font-bold text-[#14532D]">{park.name}</h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#166534]" /> {park.locationLabel} • {park.address}
              </p>
              <p className="mt-2 line-clamp-2 flex-1 text-xs text-gray-600">{park.description}</p>
              <div className="mt-3 flex gap-2 text-xs">
                <span className="rounded bg-[#F0FDF4] px-2 py-0.5 font-semibold text-[#166534]">
                  {park.totalComplaints ?? 0} complaints
                </span>
                <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                  {park.images.length} photos
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-green-50 pt-3">
                <Button variant="secondary" size="sm" icon={<ImagePlus className="h-3.5 w-3.5" />} onClick={() => setPhotoModalPark(park)}>
                  Photos
                </Button>
                <Button variant="outline" size="sm" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(park)}>
                  Edit
                </Button>
                <Link to={`/parks/${park.slug}`}>
                  <Button variant="ghost" size="sm" icon={<ExternalLink className="h-3.5 w-3.5" />}>
                    View
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto text-red-600 hover:bg-red-50"
                  onClick={() => deletePark(park)}
                  aria-label="Delete park"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Park — ${editing.name}` : 'Add New City Park'}
        size="lg"
      >
        <form onSubmit={savePark} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel required>Park Name</FieldLabel>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClassName}
              />
            </div>
            <div>
              <FieldLabel required>Zone / District Label</FieldLabel>
              <input
                required
                value={form.locationLabel}
                onChange={(e) => setForm({ ...form, locationLabel: e.target.value })}
                placeholder="e.g., North Zone"
                className={inputClassName}
              />
            </div>
          </div>
          <div>
            <FieldLabel required>Street Address</FieldLabel>
            <input
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel required>Description</FieldLabel>
            <textarea
              required
              rows={3}
              minLength={10}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClassName}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel>Opening Hours</FieldLabel>
              <input
                value={form.openingHours}
                onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                className={inputClassName}
              />
            </div>
            <div>
              <FieldLabel>Area (Acres)</FieldLabel>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={form.areaAcres}
                onChange={(e) => setForm({ ...form, areaAcres: e.target.value })}
                className={inputClassName}
              />
            </div>
          </div>
          <div>
            <FieldLabel hint="Comma separated">Facilities</FieldLabel>
            <input
              value={form.facilities}
              onChange={(e) => setForm({ ...form, facilities: e.target.value })}
              placeholder="Walking Track, Restrooms, Playground, Drinking Water"
              className={inputClassName}
            />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 rounded border-green-300 text-[#166534]"
            />
            Park is active and open to citizen complaints
          </label>
          <div className="flex justify-end gap-2 border-t border-green-100 pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Create Park'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Park Photo Manager Modal */}
      <Modal
        open={Boolean(photoModalPark)}
        onClose={() => {
          setPhotoModalPark(null);
          setNewPhotos([]);
        }}
        title={photoModalPark ? `Photos — ${photoModalPark.name}` : 'Park Photos'}
        size="lg"
      >
        {photoModalPark && (
          <div className="space-y-6">
            <div>
              <h3 className="mb-2 text-sm font-bold text-[#14532D]">
                Existing Photographs ({photoModalPark.images.length})
              </h3>
              {photoModalPark.images.length === 0 ? (
                <p className="rounded-xl bg-[#F0FDF4] p-4 text-center text-xs text-gray-500">
                  No photos uploaded for this park yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {photoModalPark.images.map((img) => (
                    <div key={img.id} className="relative overflow-hidden rounded-xl border border-green-200">
                      <img src={img.url} alt={img.originalName} className="h-28 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => deleteParkPhoto(photoModalPark.id, img.id)}
                        className="absolute right-1.5 top-1.5 rounded-full bg-red-600 p-1 text-white hover:bg-red-700"
                        aria-label="Delete photo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-green-100 pt-5">
              <PhotoUploader photos={newPhotos} onChange={setNewPhotos} label="Upload New Park Photos" />
              <div className="mt-4 flex justify-end">
                <Button
                  loading={uploadingPhotos}
                  disabled={newPhotos.length === 0}
                  onClick={uploadParkPhotos}
                >
                  Upload Selected Photos
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
