import React, { useCallback, useEffect, useState } from 'react';
import { HardHat, Plus, UserCheck, UserX } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import type { AdminUserItem } from '../../types';
import { Button, Card, EmptyState, Modal, Spinner } from '../../components/ui/Primitives';
import { FieldLabel, inputClassName } from '../../components/ui/Badges';

export function AdminStaffPage() {
  const toast = useToast();
  const [staff, setStaff] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    employeeCode: '',
    department: 'Park Maintenance',
    specialization: 'General Repairs',
    zone: 'Central District',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ users: AdminUserItem[] }>('/api/admin/users?role=STAFF');
      setStaff(data.users);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/api/admin/staff', form);
      toast.success('Maintenance staff account created');
      setModalOpen(false);
      setForm({
        fullName: '',
        email: '',
        password: '',
        phone: '',
        employeeCode: '',
        department: 'Park Maintenance',
        specialization: 'General Repairs',
        zone: 'Central District',
      });
      await load();
    } catch (err) {
      toast.error('Creation failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (member: AdminUserItem) => {
    try {
      await api.patch(`/api/admin/users/${member.id}/status`, { isActive: !member.isActive });
      toast.success(member.isActive ? 'Staff deactivated' : 'Staff activated');
      await load();
    } catch (err) {
      toast.error('Update failed', err instanceof Error ? err.message : undefined);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14532D]">Maintenance Staff Management</h1>
          <p className="text-sm text-gray-600">Create field crew accounts, track active workloads, and manage status.</p>
        </div>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Add Staff Member
        </Button>
      </div>

      {staff.length === 0 ? (
        <EmptyState
          icon={<HardHat className="h-7 w-7" />}
          title="No maintenance staff yet"
          description="Add your first maintenance technician so administrators can assign complaints."
          action={<Button onClick={() => setModalOpen(true)}>Add Staff Member</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="bg-[#F0FDF4]">
                <tr className="border-b border-green-100 text-xs font-semibold uppercase text-[#14532D]">
                  <th className="px-4 py-3">Staff Member</th>
                  <th className="px-4 py-3">Code & Department</th>
                  <th className="px-4 py-3">Specialization / Zone</th>
                  <th className="px-4 py-3">Workload</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-green-50">
                {staff.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F0FDF4]/60">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#14532D]">{m.fullName}</p>
                      <p className="text-xs text-gray-500">
                        {m.email} {m.phone ? `• ${m.phone}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-mono font-semibold text-[#166534]">{m.staffProfile?.employeeCode}</p>
                      <p className="text-gray-600">{m.staffProfile?.department}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-gray-800">{m.staffProfile?.specialization}</p>
                      <p className="text-gray-500">{m.staffProfile?.zone || 'All zones'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="rounded bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                        {m.activeTasks} active
                      </span>{' '}
                      <span className="rounded bg-[#DCFCE7] px-2 py-0.5 font-semibold text-[#14532D]">
                        {m.completedTasks} closed
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          m.isActive ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {m.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant={m.isActive ? 'outline' : 'secondary'}
                        size="sm"
                        icon={m.isActive ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                        onClick={() => toggleActive(m)}
                      >
                        {m.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Maintenance Staff Account" size="lg">
        <form onSubmit={createStaff} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel required>Full Name</FieldLabel>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputClassName} />
            </div>
            <div>
              <FieldLabel required>Employee Code</FieldLabel>
              <input required placeholder="e.g., SP-STF-101" value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} className={inputClassName} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel required>Email Address</FieldLabel>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClassName} />
            </div>
            <div>
              <FieldLabel>Phone Number</FieldLabel>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClassName} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel required>Department</FieldLabel>
              <input required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputClassName} />
            </div>
            <div>
              <FieldLabel required>Specialization</FieldLabel>
              <input required value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="Electrical, Plumbing, Horticulture..." className={inputClassName} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel>Assigned Zone</FieldLabel>
              <input value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} className={inputClassName} />
            </div>
            <div>
              <FieldLabel required hint="Min 8 chars, letters + numbers">Temporary Password</FieldLabel>
              <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputClassName} />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-green-100 pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create Staff Account</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
