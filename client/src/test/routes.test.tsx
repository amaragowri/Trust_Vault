import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { AppRoutes } from '@/App';
import { authService } from '@/services/authService';
import { adminService } from '@/services/adminService';
import { ApiError } from '@/services/api';
import { renderWithProviders } from './testUtils';

describe('Route Protection & Authorization', () => {
  it('redirects unauthenticated users from protected routes to login', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockRejectedValue(
      new ApiError({ status: 401, message: 'Unauthorized' })
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/documents'] });

    expect(await screen.findByText(/sign in to your vault/i)).toBeInTheDocument();
  });

  it('blocks non-admin users from admin routes and redirects to unauthorized page', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({
      user: {
        id: 2,
        fullName: 'Bob User',
        email: 'bob@example.com',
        role: 'user',
        status: 'active',
        createdAt: '2026-01-01T00:00:00Z',
      },
    });

    renderWithProviders(<AppRoutes />, { initialEntries: ['/admin'] });

    expect(await screen.findByText(/access denied \(403\)/i)).toBeInTheDocument();
  });

  it('allows admin users to access admin dashboard', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({
      user: {
        id: 1,
        fullName: 'Admin User',
        email: 'admin@example.com',
        role: 'admin',
        status: 'active',
        createdAt: '2026-01-01T00:00:00Z',
      },
    });
    vi.spyOn(adminService, 'getAdminStats').mockResolvedValue({
      totalUsers: 12,
      totalDocuments: 40,
      activePermissions: 18,
      totalSecurityEvents: 3,
      failedAccessAttempts: 1,
      recentActivity: [],
      systemStats: {
        storageUsedBytes: 1048576,
        auditEntriesCount: 55,
        activeSessionsCount: 4,
      },
    });

    renderWithProviders(<AppRoutes />, { initialEntries: ['/admin'] });

    expect(await screen.findByText(/system statistics/i)).toBeInTheDocument();
    expect(screen.getByText('40')).toBeInTheDocument();
  });
});
