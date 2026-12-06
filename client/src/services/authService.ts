import { apiRequest, setCsrfToken } from './api';
import type { AuthSession, User } from '@/types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export const authService = {
  async getCurrentSession(): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>('/auth/me', {
      method: 'GET',
      skipUnauthorizedEvent: true,
    });
    if (session.csrfToken) {
      setCsrfToken(session.csrfToken);
    }
    return session;
  },

  async login(payload: LoginPayload): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>('/auth/login', {
      method: 'POST',
      body: payload,
      skipUnauthorizedEvent: true,
    });
    if (session.csrfToken) {
      setCsrfToken(session.csrfToken);
    }
    return session;
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>('/auth/register', {
      method: 'POST',
      body: payload,
      skipUnauthorizedEvent: true,
    });
    if (session.csrfToken) {
      setCsrfToken(session.csrfToken);
    }
    return session;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<void>('/auth/logout', {
        method: 'POST',
      });
    } finally {
      setCsrfToken(null);
    }
  },

  async getUserByEmail(email: string): Promise<Pick<User, 'id' | 'email' | 'fullName'>> {
    const encoded = encodeURIComponent(email.trim().toLowerCase());
    return apiRequest<Pick<User, 'id' | 'email' | 'fullName'>>(`/users/lookup?email=${encoded}`, {
      method: 'GET',
    });
  },
};
