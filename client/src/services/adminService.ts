import { apiRequest } from './api';
import type { AccountStatus, AdminStats, User, UserRole } from '@/types';

export const adminService = {
  async getAdminStats(): Promise<AdminStats> {
    return apiRequest<AdminStats>('/admin/stats', { method: 'GET' });
  },

  async listUsers(params?: {
    search?: string;
    role?: UserRole | 'all';
    status?: AccountStatus | 'all';
    page?: number;
    limit?: number;
  }): Promise<{ users: User[]; total: number }> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.role && params.role !== 'all') query.set('role', params.role);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return apiRequest<{ users: User[]; total: number }>(`/admin/users${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },

  async updateUserStatus(userId: number | string, status: AccountStatus): Promise<User> {
    return apiRequest<User>(`/admin/users/${encodeURIComponent(String(userId))}/status`, {
      method: 'PATCH',
      body: { status },
    });
  },
};
