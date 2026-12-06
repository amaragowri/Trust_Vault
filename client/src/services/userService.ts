import { apiRequest } from './api';
import type { SecuritySettings, User, UserSessionInfo } from '@/types';

export interface UpdateProfilePayload {
  fullName: string;
  email: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const userService = {
  async getProfile(): Promise<User> {
    return apiRequest<User>('/profile', { method: 'GET' });
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<User> {
    return apiRequest<User>('/profile', {
      method: 'PATCH',
      body: payload,
    });
  },

  async changePassword(payload: ChangePasswordPayload): Promise<void> {
    return apiRequest<void>('/security/password', {
      method: 'POST',
      body: payload,
    });
  },

  async getSecuritySettings(): Promise<SecuritySettings> {
    return apiRequest<SecuritySettings>('/security/settings', { method: 'GET' });
  },

  async updateSecuritySettings(payload: Partial<SecuritySettings>): Promise<SecuritySettings> {
    return apiRequest<SecuritySettings>('/security/settings', {
      method: 'PATCH',
      body: payload,
    });
  },

  async listSessions(): Promise<UserSessionInfo[]> {
    return apiRequest<UserSessionInfo[]>('/sessions', { method: 'GET' });
  },

  async revokeOtherSessions(): Promise<void> {
    return apiRequest<void>('/sessions/revoke-others', { method: 'POST' });
  },
};
