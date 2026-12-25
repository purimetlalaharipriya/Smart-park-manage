import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Tag,
  User,
  HardHat,
  CheckCircle2,
  XCircle,
  RotateCcw,
  UserCheck,
  Play,
  Upload,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { AdminUserItem, ComplaintDetail, ComplaintPriority } from '../../types';
import { Button, Card, Spinner } from '../../components/ui/Primitives';
import { FieldLabel, inputClassName, PriorityBadge, StatusBadge } from '../../components/ui/Badges';
import { ComplaintStatusStepper, ComplaintTimeline } from '../../components/complaints/ComplaintTimeline';
import { BeforeAfterCompare, PhotoGallerySection } from '../../components/complaints/PhotoGallery';
import { PhotoUploader, type SelectedPhoto } from '../../components/complaints/PhotoUploader';
import { formatDateTime } from '../../lib/format';

export function ComplaintDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [staffList, setStaffList] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Admin action states
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assignPriority, setAssignPriority] = useState<ComplaintPriority>('MEDIUM');
  const [reviewNote, setReviewNote] = useState('');
  const [verifyNote, setVerifyNote] = useState('');

  // Staff action states
  const [progressNote, setProgressNote] = useState('');
  const [progressPhotos, setProgressPhotos] = useState<SelectedPhoto[]>([]);
  const [completionSummary, setCompletionSummary] = useState('');
  const [materialsUsed, setMaterialsUsed] = useState('');
  const [workHours, setWorkHours] = useState('');
  const [completionPhotos, setCompletionPhotos] = useState<SelectedPhoto[]>([]);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<{ complaint: ComplaintDetail }>(`/api/complaints/${encodeURIComponent(id)}`);
      setComplaint(data.complaint);
      setAssignPriority(data.complaint.priority);
      setSelectedStaffId(data.complaint.assignedStaff?.id || '');

      if (user?.role === 'ADMIN') {
        const usersData = await api.get<{ users: AdminUserItem[] }>('/api/admin/users?role=STAFF');
        setStaffList(usersData.users.filter((u) => u.isActive));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load complaint.');
    } finally {
      setLoading(false);
    }
  }, [id, user?.role]);

  useEffect(() => {
    load();
  }, [load]);

  const backPath =
    user?.role === 'ADMIN'
      ? '/admin/complaints'
      : user?.role === 'STAFF'
      ? '/staff/tasks'
      : '/visitor/complaints';

  const runAction = async (fn: () => Promise<{ complaint: ComplaintDetail }>, okMsg: string, reset?: () => void) => {
    setActionLoading(true);
    try {
      const data = await fn();
      setComplaint(data.complaint);
      if (reset) reset();
      toast.success(okMsg);
    } catch (e) {
      toast.error('Action failed', e instanceof Error ? e.message : undefined);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <Spinner label="Loading complaint details..." />;
  if (error || !complaint) {
    return (
      <Card className="p-10 text-center">
        <p className="text-lg font-bold text-[#14532D]">{error || 'Complaint not found'}</p>
        <Link to={backPath} className="mt-4 inline-block">
          <Button variant="outline" icon={<ArrowLeft className="h-4 w-4" />}>
            Go Back
          </Button>
        </Link>
      </Card>
    );
  }

  const isAdmin = user?.role === 'ADMIN';
  const isAssignedStaff = user?.role === 'STAFF' && complaint.assignedStaff?.id === user.id;

  const canAdminAssign = ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'REWORK_REQUIRED'].includes(
    complaint.status
  );
  const canAdminReview = ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'REWORK_REQUIRED'].includes(
    complaint.status
  );
  const canAdminVerify = complaint.status === 'RESOLVED_PENDING_VERIFICATION';
  const canStaffAccept = isAssignedStaff && ['ASSIGNED', 'REWORK_REQUIRED'].includes(complaint.status);
  const canStaffWork = isAssignedStaff && ['ASSIGNED', 'IN_PROGRESS', 'REWORK_REQUIRED'].includes(complaint.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={backPath} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#166534] hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to List
        </Link>
        <span className="rounded-lg bg-[#DCFCE7] px-3 py-1 font-mono text-sm font-bold text-[#14532D]">
          {complaint.trackingId}
        </span>
      </div>

      {/* Main Header & Status */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-green-100 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#14532D]">{complaint.title}</h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-700">{complaint.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={complaint.priority} />
            <StatusBadge status={complaint.status} />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
            <div>
              <p className="text-xs font-medium text-gray-500">Park & Specific Spot</p>
              <p className="font-semibold text-[#1F2937]">{complaint.park.name}</p>
              <p className="text-xs text-gray-600">{complaint.locationInPark}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Tag className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
            <div>
              <p className="text-xs font-medium text-gray-500">Category</p>
              <p className="font-semibold text-[#1F2937]">{complaint.category.name}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <User className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
            <div>
              <p className="text-xs font-medium text-gray-500">Reported By</p>
              <p className="font-semibold text-[#1F2937]">{complaint.visitor.fullName}</p>
              {complaint.visitor.email && <p className="text-xs text-gray-600">{complaint.visitor.email}</p>}
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <HardHat className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
            <div>
              <p className="text-xs font-medium text-gray-500">Assigned Staff</p>
              {complaint.assignedStaff ? (
                <>
                  <p className="font-semibold text-[#1F2937]">{complaint.assignedStaff.fullName}</p>
                  <p className="text-xs text-gray-600">
                    {complaint.assignedStaff.employeeCode} • {complaint.assignedStaff.department}
                  </p>
                </>
              ) : (
                <p className="text-xs font-medium text-amber-700">Not assigned yet</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-green-50 pt-5">
          <ComplaintStatusStepper status={complaint.status} />
        </div>

        {complaint.rejectionReason && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
            <strong>Rejection Reason:</strong> {complaint.rejectionReason}
          </div>
        )}
        {complaint.reworkReason && complaint.status === 'REWORK_REQUIRED' && (
          <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900">
            <strong>Administrator Rework Instructions:</strong> {complaint.reworkReason}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-500">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" /> Submitted: {formatDateTime(complaint.submittedAt)}
          </span>
          {complaint.assignedAt && <span>Assigned: {formatDateTime(complaint.assignedAt)}</span>}
          {complaint.startedAt && <span>Started: {formatDateTime(complaint.startedAt)}</span>}
          {complaint.resolvedAt && <span>Resolution Submitted: {formatDateTime(complaint.resolvedAt)}</span>}
          {complaint.closedAt && <span>Verified & Closed: {formatDateTime(complaint.closedAt)}</span>}
        </div>
      </Card>

      {/* Before & After Comparison */}
      <BeforeAfterCompare
        originalImages={complaint.images.original}
        completionImages={complaint.images.completion}
      />

      {/* Stage-separated Photographs */}
      <Card className="space-y-6 p-6">
        <h2 className="text-lg font-bold text-[#14532D]">Photographic Evidence</h2>
        <PhotoGallerySection
          title="1. Original Complaint Photos"
          subtitle="Submitted by the citizen reporter"
          images={complaint.images.original}
          badgeClass="bg-sky-100 text-sky-800"
        />
        <PhotoGallerySection
          title="2. Maintenance Progress Photos"
          subtitle="Uploaded by field staff during repair work"
          images={complaint.images.progress}
          badgeClass="bg-amber-100 text-amber-800"
        />
        <PhotoGallerySection
          title="3. Completion Photos"
          subtitle="Final proof submitted for administrator verification"
          images={complaint.images.completion}
          badgeClass="bg-[#DCFCE7] text-[#14532D]"
        />
      </Card>

      {/* ADMIN ACTION PANEL */}
      {isAdmin && (canAdminVerify || canAdminAssign || canAdminReview) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {canAdminVerify && (
            <Card className="border-2 border-[#22C55E] p-6 lg:col-span-2">
              <div className="flex items-center gap-2 text-[#14532D]">
                <CheckCircle2 className="h-5 w-5 text-[#166534]" />
                <h2 className="text-lg font-bold">Verify Completed Maintenance Work</h2>
              </div>
              <p className="mt-1 text-xs text-gray-600">
                Inspect the completion summary and before-and-after photographs before approving closure or requesting rework.
              </p>
              {complaint.resolutionSummary && (
                <div className="mt-4 rounded-xl bg-[#F0FDF4] p-4 text-sm text-[#1F2937]">
                  <p className="text-xs font-bold uppercase text-[#166534]">Staff Completion Summary</p>
                  <p className="mt-1">{complaint.resolutionSummary}</p>
                </div>
              )}
              <div className="mt-4">
                <FieldLabel htmlFor="verify-note">Verification Notes / Rework Instructions</FieldLabel>
                <textarea
                  id="verify-note"
                  rows={3}
                  value={verifyNote}
                  onChange={(e) => setVerifyNote(e.target.value)}
                  placeholder="Optional approval comment, or mandatory explanation when requesting rework..."
                  className={inputClassName}
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button
                  loading={actionLoading}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={() =>
                    runAction(
                      () =>
                        api.post(`/api/complaints/${complaint.id}/verify`, {
                          decision: 'APPROVE',
                          note: verifyNote || 'Completed maintenance work verified and approved.',
                        }),
                      'Complaint verified and closed!',
                      () => setVerifyNote('')
                    )
                  }
                >
                  Approve & Close Complaint
                </Button>
                <Button
                  variant="amber"
                  loading={actionLoading}
                  icon={<RotateCcw className="h-4 w-4" />}
                  onClick={() =>
                    runAction(
                      () =>
                        api.post(`/api/complaints/${complaint.id}/verify`, {
                          decision: 'REWORK',
                          note: verifyNote,
                        }),
                      'Returned to maintenance staff for rework.',
                      () => setVerifyNote('')
                    )
                  }
                >
                  Request Rework
                </Button>
              </div>
            </Card>
          )}

          {canAdminAssign && (
            <Card className="p-6">
              <div className="flex items-center gap-2 text-[#14532D]">
                <UserCheck className="h-5 w-5 text-[#166534]" />
                <h2 className="text-base font-bold">Assign Maintenance Staff & Priority</h2>
              </div>
              <div className="mt-4 space-y-4">
                <div>
                  <FieldLabel htmlFor="a-staff" required>
                    Maintenance Staff
                  </FieldLabel>
                  <select
                    id="a-staff"
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className={inputClassName}
                  >
                    <option value="">Select staff member...</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} — {s.staffProfile?.department || 'Field Crew'} ({s.activeTasks} active)
                      </option>
                    ))}
                  </select>
                  {staffList.length === 0 && (
                    <p className="mt-1 text-xs text-amber-700">
                      No active staff accounts yet. Create one in <Link to="/admin/staff" className="underline font-semibold">Maintenance Staff</Link>.
                    </p>
                  )}
                </div>
                <div>
                  <FieldLabel htmlFor="a-priority">Priority</FieldLabel>
                  <select
                    id="a-priority"
                    value={assignPriority}
                    onChange={(e) => setAssignPriority(e.target.value as ComplaintPriority)}
                    className={inputClassName}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="CRITICAL">Critical</option>
                  </select>
                </div>
                <div>
                  <FieldLabel htmlFor="a-notes">Assignment Instructions</FieldLabel>
                  <textarea
                    id="a-notes"
                    rows={2}
                    value={assignNotes}
                    onChange={(e) => setAssignNotes(e.target.value)}
                    placeholder="Optional notes for the field technician..."
                    className={inputClassName}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    loading={actionLoading}
                    disabled={!selectedStaffId}
                    icon={<UserCheck className="h-4 w-4" />}
                    onClick={() =>
                      runAction(
                        () =>
                          api.post(`/api/complaints/${complaint.id}/assign`, {
                            staffId: selectedStaffId,
                            priority: assignPriority,
                            notes: assignNotes,
                          }),
                        'Task assigned to maintenance staff.',
                        () => setAssignNotes('')
                      )
                    }
                  >
                    {complaint.assignedStaff ? 'Reassign Staff' : 'Assign Staff'}
                  </Button>
                  {assignPriority !== complaint.priority && (
                    <Button
                      variant="outline"
                      loading={actionLoading}
                      onClick={() =>
                        runAction(
                          () =>
                            api.patch(`/api/complaints/${complaint.id}/priority`, {
                              priority: assignPriority,
                              note: assignNotes,
                            }),
                          'Priority updated.'
                        )
                      }
                    >
                      Update Priority Only
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}

          {canAdminReview && (
            <Card className="p-6">
              <div className="flex items-center gap-2 text-[#14532D]">
                <ShieldAlert className="h-5 w-5 text-[#166534]" />
                <h2 className="text-base font-bold">Administrative Review / Reject</h2>
              </div>
              <div className="mt-4 space-y-4">
                <div>
                  <FieldLabel htmlFor="r-note">Review Note or Rejection Reason</FieldLabel>
                  <textarea
                    id="r-note"
                    rows={4}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Enter review remarks (required when rejecting a complaint)..."
                    className={inputClassName}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {complaint.status === 'SUBMITTED' && (
                    <Button
                      variant="secondary"
                      loading={actionLoading}
                      onClick={() =>
                        runAction(
                          () =>
                            api.post(`/api/complaints/${complaint.id}/review`, {
                              action: 'UNDER_REVIEW',
                              note: reviewNote || 'Complaint acknowledged and placed under review.',
                            }),
                          'Marked Under Review.',
                          () => setReviewNote('')
                        )
                      }
                    >
                      Mark Under Review
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    loading={actionLoading}
                    icon={<XCircle className="h-4 w-4" />}
                    onClick={() =>
                      runAction(
                        () =>
                          api.post(`/api/complaints/${complaint.id}/review`, {
                            action: 'REJECTED',
                            note: reviewNote,
                          }),
                        'Complaint rejected.',
                        () => setReviewNote('')
                      )
                    }
                  >
                    Reject Complaint
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* STAFF ACTION PANEL */}
      {isAssignedStaff && canStaffWork && (
        <div className="space-y-6">
          <div className="rounded-xl border border-green-200 bg-[#DCFCE7]/50 px-4 py-3 text-xs font-medium text-[#14532D]">
            Note: Maintenance staff cannot directly close complaints. Submit your completion report with proof
            photographs so the administrator can verify and close this complaint.
          </div>

          {canStaffAccept && (
            <Card className="flex flex-wrap items-center justify-between gap-4 border-2 border-[#22C55E] p-5">
              <div>
                <h2 className="text-base font-bold text-[#14532D]">
                  {complaint.status === 'REWORK_REQUIRED' ? 'Resume Rework Task' : 'Accept Assigned Task'}
                </h2>
                <p className="text-xs text-gray-600">Mark this task In Progress so the citizen and admin know work has started.</p>
              </div>
              <Button
                loading={actionLoading}
                icon={<Play className="h-4 w-4" />}
                onClick={() =>
                  runAction(
                    () => api.post(`/api/complaints/${complaint.id}/accept`, {}),
                    'Task accepted and marked In Progress.'
                  )
                }
              >
                {complaint.status === 'REWORK_REQUIRED' ? 'Start Rework' : 'Accept & Start Work'}
              </Button>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="text-base font-bold text-[#14532D]">Post Progress Update</h2>
              <p className="mt-1 text-xs text-gray-500">Log site visits, partial repairs, and progress photos.</p>
              <div className="mt-4 space-y-4">
                <div>
                  <FieldLabel htmlFor="prog-note" required>
                    Progress Description
                  </FieldLabel>
                  <textarea
                    id="prog-note"
                    rows={3}
                    value={progressNote}
                    onChange={(e) => setProgressNote(e.target.value)}
                    placeholder="Describe current work done or materials awaited..."
                    className={inputClassName}
                  />
                </div>
                <PhotoUploader
                  photos={progressPhotos}
                  onChange={setProgressPhotos}
                  label="Progress Photographs"
                />
                <Button
                  variant="secondary"
                  loading={actionLoading}
                  icon={<Upload className="h-4 w-4" />}
                  onClick={() => {
                    const fd = new FormData();
                    fd.append('note', progressNote);
                    for (const p of progressPhotos) fd.append('images', p.file);
                    runAction(
                      () => api.post(`/api/complaints/${complaint.id}/progress`, fd),
                      'Progress update posted.',
                      () => {
                        setProgressNote('');
                        setProgressPhotos([]);
                      }
                    );
                  }}
                >
                  Submit Progress Update
                </Button>
              </div>
            </Card>

            <Card className="border-2 border-green-200 p-6">
              <h2 className="text-base font-bold text-[#14532D]">Submit Completed Work for Verification</h2>
              <p className="mt-1 text-xs text-gray-500">Attach clear completion photos for administrator sign-off.</p>
              <div className="mt-4 space-y-4">
                <div>
                  <FieldLabel htmlFor="comp-sum" required>
                    Completion Summary
                  </FieldLabel>
                  <textarea
                    id="comp-sum"
                    rows={3}
                    value={completionSummary}
                    onChange={(e) => setCompletionSummary(e.target.value)}
                    placeholder="Explain the repair performed and confirm the area is safe..."
                    className={inputClassName}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="comp-mat">Materials Used</FieldLabel>
                    <input
                      id="comp-mat"
                      value={materialsUsed}
                      onChange={(e) => setMaterialsUsed(e.target.value)}
                      placeholder="e.g., 2 LED fixtures, sealant"
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="comp-hrs">Work Hours</FieldLabel>
                    <input
                      id="comp-hrs"
                      type="number"
                      step="0.5"
                      min="0"
                      value={workHours}
                      onChange={(e) => setWorkHours(e.target.value)}
                      placeholder="e.g., 2.5"
                      className={inputClassName}
                    />
                  </div>
                </div>
                <PhotoUploader
                  photos={completionPhotos}
                  onChange={setCompletionPhotos}
                  label="Completion Photographs"
                />
                <Button
                  loading={actionLoading}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={() => {
                    const fd = new FormData();
                    fd.append('summary', completionSummary);
                    if (materialsUsed) fd.append('materialsUsed', materialsUsed);
                    if (workHours) fd.append('workHours', workHours);
                    for (const p of completionPhotos) fd.append('images', p.file);
                    runAction(
                      () => api.post(`/api/complaints/${complaint.id}/resolve`, fd),
                      'Submitted for administrator verification!',
                      () => {
                        setCompletionSummary('');
                        setMaterialsUsed('');
                        setWorkHours('');
                        setCompletionPhotos([]);
                      }
                    );
                  }}
                >
                  Submit for Verification
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Resolution Reports History */}
      {complaint.resolutions.length > 0 && (
        <Card className="p-6">
          <h2 className="mb-4 text-lg font-bold text-[#14532D]">Resolution & Verification Reports</h2>
          <div className="space-y-4">
            {complaint.resolutions.map((r) => (
              <div key={r.id} className="rounded-xl border border-green-100 bg-[#F0FDF4]/60 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[#14532D]">Submitted by {r.submittedByName}</p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      r.verificationStatus === 'APPROVED'
                        ? 'bg-[#DCFCE7] text-[#14532D]'
                        : r.verificationStatus === 'REWORK_REQUIRED'
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-teal-100 text-teal-800'
                    }`}
                  >
                    {r.verificationStatus.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-2 text-gray-800">{r.summary}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                  {r.materialsUsed && <span>Materials: {r.materialsUsed}</span>}
                  {r.workHours !== null && <span>Hours: {r.workHours}h</span>}
                  <span>Submitted: {formatDateTime(r.submittedAt)}</span>
                </div>
                {r.verificationNote && (
                  <p className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-gray-700 border border-green-100">
                    <strong>Admin Verification ({r.verifiedByName || 'Admin'}):</strong> {r.verificationNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Full Audit Timeline */}
      <Card className="p-6">
        <h2 className="mb-5 text-lg font-bold text-[#14532D]">Complete Complaint History</h2>
        <ComplaintTimeline history={complaint.history} />
      </Card>
    </div>
  );
}
