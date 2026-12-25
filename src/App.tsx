import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

import { HomePage } from './pages/public/HomePage';
import { ParksPage } from './pages/public/ParksPage';
import { ParkDetailPage } from './pages/public/ParkDetailPage';
import { TrackComplaintPage } from './pages/public/TrackComplaintPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

import { NotificationsPage } from './pages/shared/NotificationsPage';
import { ProfilePage } from './pages/shared/ProfilePage';

import { VisitorDashboard } from './pages/visitor/VisitorDashboard';
import { SubmitComplaintPage } from './pages/visitor/SubmitComplaintPage';
import { VisitorComplaintsPage } from './pages/visitor/VisitorComplaintsPage';
import { ComplaintDetailPage } from './pages/visitor/ComplaintDetailPage';

import { StaffDashboard } from './pages/staff/StaffDashboard';
import { StaffTasksPage } from './pages/staff/StaffTasksPage';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminComplaintsPage } from './pages/admin/AdminComplaintsPage';
import { AdminParksPage } from './pages/admin/AdminParksPage';
import { AdminStaffPage } from './pages/admin/AdminStaffPage';
import { AdminVisitorsPage } from './pages/admin/AdminVisitorsPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminActivityLogsPage } from './pages/admin/AdminActivityLogsPage';

export function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public civic website */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/parks" element={<ParksPage />} />
              <Route path="/parks/:id" element={<ParkDetailPage />} />
              <Route path="/track" element={<TrackComplaintPage />} />
            </Route>

            {/* Authentication */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Authenticated role-based workspaces */}
            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              {/* Shared authenticated pages */}
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/complaints/:id" element={<ComplaintDetailPage />} />

              {/* Visitor / Citizen routes */}
              <Route
                path="/visitor"
                element={
                  <ProtectedRoute roles={['VISITOR']}>
                    <VisitorDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/visitor/submit"
                element={
                  <ProtectedRoute roles={['VISITOR', 'ADMIN']}>
                    <SubmitComplaintPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/visitor/complaints"
                element={
                  <ProtectedRoute roles={['VISITOR']}>
                    <VisitorComplaintsPage />
                  </ProtectedRoute>
                }
              />

              {/* Maintenance Staff routes */}
              <Route
                path="/staff"
                element={
                  <ProtectedRoute roles={['STAFF']}>
                    <StaffDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff/tasks"
                element={
                  <ProtectedRoute roles={['STAFF']}>
                    <StaffTasksPage />
                  </ProtectedRoute>
                }
              />

              {/* Administrator routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/complaints"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminComplaintsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/parks"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminParksPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/staff"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminStaffPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/visitors"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminVisitorsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/categories"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminCategoriesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/activity"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminActivityLogsPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  );
}

export default App;
