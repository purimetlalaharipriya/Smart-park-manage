import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Tags } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { Category } from '../../types';
import { Button, Card, Modal, Spinner } from '../../components/ui/Primitives';
import { FieldLabel, inputClassName } from '../../components/ui/Badges';

export function AdminCategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', sortOrder: '10', isActive: true });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ categories: Category[] }>('/api/categories?includeInactive=true');
      setCategories(data.categories);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', sortOrder: String(categories.length + 1), isActive: true });
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setForm({
      name: cat.name,
      description: cat.description || '',
      sortOrder: String(cat.sortOrder),
      isActive: cat.isActive,
    });
    setModalOpen(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        sortOrder: Number.parseInt(form.sortOrder, 10) || 10,
        isActive: form.isActive,
      };
      if (editing) {
        await api.patch(`/api/categories/${editing.id}`, payload);
        toast.success('Category updated');
      } else {
        await api.post('/api/categories', payload);
        toast.success('Category added');
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (cat: Category) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.delete(`/api/categories/${cat.id}`);
      toast.success('Category deleted');
      await load();
    } catch (err) {
      toast.error('Cannot delete', err instanceof Error ? err.message : undefined);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14532D]">Complaint Categories</h1>
          <p className="text-sm text-gray-600">Manage maintenance categories shown on the complaint submission form.</p>
        </div>
        <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Add Category
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#F0FDF4]">
              <tr className="border-b border-green-100 text-xs font-semibold uppercase text-[#14532D]">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Linked Complaints</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-green-50">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-[#F0FDF4]/60">
                  <td className="px-4 py-3 text-xs font-mono text-gray-500">#{cat.sortOrder}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Tags className="h-4 w-4 text-[#166534]" />
                      <span className="font-bold text-[#14532D]">{cat.name}</span>
                    </div>
                    {cat.description && <p className="mt-0.5 text-xs text-gray-500">{cat.description}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-gray-700">{cat.complaintCount}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        cat.isActive ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {cat.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <Button variant="outline" size="sm" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(cat)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => remove(cat)}
                        aria-label="Delete category"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={save} className="space-y-4">
          <div>
            <FieldLabel required>Category Name</FieldLabel>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClassName} />
          </div>
          <div>
            <FieldLabel>Description</FieldLabel>
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClassName} />
          </div>
          <div>
            <FieldLabel>Display Order</FieldLabel>
            <input type="number" min={0} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} className={inputClassName} />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-4 w-4" />
            Active for citizen submissions
          </label>
          <div className="flex justify-end gap-2 border-t border-green-100 pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
