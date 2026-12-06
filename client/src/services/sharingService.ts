import { apiRequest } from './api';
import type { PermissionType, ShareRecord, ShareStatus } from '@/types';

export interface GrantSharePayload {
  email: string;
  permission: PermissionType;
}

export interface UpdateSharePayload {
  permission: PermissionType;
}

export const sharingService = {
  async listDocumentShares(documentId: string): Promise<ShareRecord[]> {
    return apiRequest<ShareRecord[]>(`/documents/${encodeURIComponent(documentId)}/shares`, {
      method: 'GET',
    });
  },

  async grantAccess(documentId: string, payload: GrantSharePayload): Promise<ShareRecord> {
    return apiRequest<ShareRecord>(`/documents/${encodeURIComponent(documentId)}/shares`, {
      method: 'POST',
      body: payload,
    });
  },

  async updatePermission(
    documentId: string,
    recipientEmail: string,
    payload: UpdateSharePayload
  ): Promise<ShareRecord> {
    return apiRequest<ShareRecord>(
      `/documents/${encodeURIComponent(documentId)}/shares/${encodeURIComponent(recipientEmail)}`,
      {
        method: 'PATCH',
        body: payload,
      }
    );
  },

  async revokeAccess(documentId: string, recipientEmail: string): Promise<void> {
    return apiRequest<void>(
      `/documents/${encodeURIComponent(documentId)}/shares/${encodeURIComponent(recipientEmail)}`,
      {
        method: 'DELETE',
      }
    );
  },

  async listAllPermissions(params?: {
    search?: string;
    status?: ShareStatus | 'all';
    permission?: PermissionType | 'all';
    page?: number;
    limit?: number;
  }): Promise<{ permissions: ShareRecord[]; total: number }> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.permission && params.permission !== 'all') query.set('permission', params.permission);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return apiRequest<{ permissions: ShareRecord[]; total: number }>(
      `/permissions${qs ? `?${qs}` : ''}`,
      { method: 'GET' }
    );
  },
};
