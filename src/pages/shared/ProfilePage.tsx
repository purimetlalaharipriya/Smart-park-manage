import React, { useState } from 'react';
import { UserCircle, Lock, ShieldCheck, Briefcase } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { Button, Card } from '../../components/ui/Primitives';
import { FieldLabel, inputClassName } from '../../components/ui/Badges';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    address: user?.address || '',
    bio: user?.bio || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwd, setPwd] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  if (!user) return null;

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.patch('/api/auth/profile', profile);
      await refreshUser();
      toast.success('Profile updated');
    } catch (err) {
      toast.error('Update failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwd.newPassword !== pwd.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSavingPwd(true);
    try {
      await api.post('/api/auth/change-password', {
        currentPassword: pwd.currentPassword,
        newPassword: pwd.newPassword,
      });
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed securely');
    } catch (err) {
      toast.error('Could not change password', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14532D]">My Profile & Security</h1>
        <p className="text-sm text-gray-600">Manage your contact details and account credentials.</p>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-center gap-4 border-b border-green-100 pb-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#166534] font-display text-2xl font-bold text-white shadow-sm">
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#14532D]">{user.fullName}</h2>
            <p className="text-sm text-gray-600">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#14532D]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {user.role}
              </span>
              <span className="text-xs text-gray-500">Member since {formatDate(user.createdAt)}</span>
            </div>
          </div>
        </div>

        {user.staffProfile && (
          <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-green-200 bg-[#F0FDF4] p-4 text-sm sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-[#166534]" />
              <div>
                <p className="text-xs text-gray-500">Employee Code</p>
                <p className="font-semibold text-[#14532D]">{user.staffProfile.employeeCode}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-gray-500">Department</p>
              <p className="font-semibold text-[#14532D]">{user.staffProfile.department}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Specialization</p>
              <p className="font-semibold text-[#14532D]">{user.staffProfile.specialization}</p>
            </div>
          </div>
        )}

        <form onSubmit={saveProfile} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel htmlFor="prof-name" required>
                Full Name
              </FieldLabel>
              <input
                id="prof-name"
                required
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className={inputClassName}
              />
            </div>
            <div>
              <FieldLabel htmlFor="prof-phone">Phone Number</FieldLabel>
              <input
                id="prof-phone"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className={inputClassName}
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor="prof-address">Address / Neighborhood</FieldLabel>
            <input
              id="prof-address"
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel htmlFor="prof-bio">Bio / Notes</FieldLabel>
            <textarea
              id="prof-bio"
              rows={3}
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              className={inputClassName}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={savingProfile} icon={<UserCircle className="h-4 w-4" />}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-2 border-b border-green-100 pb-4">
          <Lock className="h-5 w-5 text-[#166534]" />
          <h2 className="text-lg font-bold text-[#14532D]">Change Password</h2>
        </div>
        <form onSubmit={changePassword} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <FieldLabel htmlFor="pwd-current" required>
              Current Password
            </FieldLabel>
            <input
              id="pwd-current"
              type="password"
              required
              value={pwd.currentPassword}
              onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })}
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel htmlFor="pwd-new" required>
              New Password
            </FieldLabel>
            <input
              id="pwd-new"
              type="password"
              required
              value={pwd.newPassword}
              onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel htmlFor="pwd-confirm" required>
              Confirm New Password
            </FieldLabel>
            <input
              id="pwd-confirm"
              type="password"
              required
              value={pwd.confirmPassword}
              onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })}
              className={inputClassName}
            />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <Button type="submit" variant="secondary" loading={savingPwd}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
