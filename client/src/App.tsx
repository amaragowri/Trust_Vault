import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AuthProvider } from '@/context/AuthContext';
import { AdminRoute, GuestRoute, ProtectedRoute } from '@/layouts/RouteGuards';

import { LandingPage } from '@/pages/auth/LandingPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { UnauthorizedPage } from '@/pages/auth/UnauthorizedPage';
import { NotFoundPage } from '@/pages/auth/NotFoundPage';

import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { MyDocumentsPage } from '@/pages/documents/MyDocumentsPage';
import { DocumentUploadPage } from '@/pages/documents/DocumentUploadPage';
import { DocumentDetailsPage } from '@/pages/documents/DocumentDetailsPage';
import { DocumentViewerPage } from '@/pages/documents/DocumentViewerPage';
import { SharedWithMePage } from '@/pages/documents/SharedWithMePage';

import { ManageAccessPage } from '@/pages/sharing/ManageAccessPage';
import { PermissionManagementPage } from '@/pages/sharing/PermissionManagementPage';

import { AuditLogsPage } from '@/pages/audit/AuditLogsPage';
import { AuditVerificationPage } from '@/pages/audit/AuditVerificationPage';
import { SecurityCenterPage } from '@/pages/security/SecurityCenterPage';
import { SecurityEventsPage } from '@/pages/security/SecurityEventsPage';
import { SessionsPage } from '@/pages/security/SessionsPage';

import { ProfilePage } from '@/pages/settings/ProfilePage';
import { SecuritySettingsPage } from '@/pages/settings/SecuritySettingsPage';

import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { UserManagementPage } from '@/pages/admin/UserManagementPage';
import { SecurityReportsPage } from '@/pages/admin/SecurityReportsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

export const AppRoutes: React.FC = () => (
  <Routes>
    {/* Public Routes */}
    <Route path="/" element={<LandingPage />} />
    <Route path="/unauthorized" element={<UnauthorizedPage />} />

    {/* Guest-Only Routes */}
    <Route element={<GuestRoute />}>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
    </Route>

    {/* Authenticated Routes */}
    <Route element={<ProtectedRoute />}>
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/documents" element={<MyDocumentsPage />} />
      <Route path="/documents/upload" element={<DocumentUploadPage />} />
      <Route path="/documents/:documentId" element={<DocumentDetailsPage />} />
      <Route path="/documents/:documentId/view" element={<DocumentViewerPage />} />
      <Route path="/documents/:documentId/access" element={<ManageAccessPage />} />
      <Route path="/shared" element={<SharedWithMePage />} />
      <Route path="/permissions" element={<PermissionManagementPage />} />
      <Route path="/audit" element={<AuditLogsPage />} />
      <Route path="/audit/verify" element={<AuditVerificationPage />} />
      <Route path="/security" element={<SecurityCenterPage />} />
      <Route path="/security/events" element={<SecurityEventsPage />} />
      <Route path="/sessions" element={<SessionsPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/settings" element={<SecuritySettingsPage />} />
    </Route>

    {/* Admin-Only Routes */}
    <Route element={<AdminRoute />}>
      <Route path="/admin" element={<AdminDashboardPage />} />
      <Route path="/admin/users" element={<UserManagementPage />} />
      <Route path="/reports" element={<SecurityReportsPage />} />
    </Route>

    {/* Fallback */}
    <Route path="*" element={<NotFoundPage />} />
  </Routes>
);

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
