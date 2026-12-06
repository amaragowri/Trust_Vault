import { apiRequest, getApiBaseUrl, getCsrfToken } from './api';
import type { DashboardStats, DocumentDetail, DocumentItem } from '@/types';

export interface DocumentListResponse {
  documents: DocumentItem[];
  total: number;
}

export const documentService = {
  async getDashboardStats(): Promise<DashboardStats> {
    return apiRequest<DashboardStats>('/dashboard', { method: 'GET' });
  },

  async listOwnedDocuments(params?: {
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    page?: number;
    limit?: number;
  }): Promise<DocumentListResponse> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.sortBy) query.set('sortBy', params.sortBy);
    if (params?.sortOrder) query.set('sortOrder', params.sortOrder);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return apiRequest<DocumentListResponse>(`/documents${qs ? `?${qs}` : ''}`, { method: 'GET' });
  },

  async listSharedWithMe(): Promise<DocumentItem[]> {
    return apiRequest<DocumentItem[]>('/documents/shared', { method: 'GET' });
  },

  async getDocumentDetail(documentId: string): Promise<DocumentDetail> {
    return apiRequest<DocumentDetail>(`/documents/${encodeURIComponent(documentId)}`, {
      method: 'GET',
    });
  },

  uploadDocument(
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<DocumentItem> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${getApiBaseUrl()}/documents/upload`, true);
      xhr.withCredentials = true;

      const csrf = getCsrfToken();
      if (csrf) {
        xhr.setRequestHeader('X-CSRF-Token', csrf);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            resolve(JSON.parse(xhr.responseText) as DocumentItem);
          } catch {
            reject(new Error('Invalid response format from upload endpoint.'));
          }
        } else {
          let message = `Upload failed (${xhr.status})`;
          try {
            const err = JSON.parse(xhr.responseText) as { message?: string; error?: string };
            message = err.message || err.error || message;
          } catch {
            // Keep default message
          }
          reject(new Error(message));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error occurred during upload.'));
      };

      xhr.send(formData);
    });
  },

  async deleteDocument(documentId: string): Promise<void> {
    return apiRequest<void>(`/documents/${encodeURIComponent(documentId)}`, {
      method: 'DELETE',
    });
  },

  getPreviewPageUrl(documentId: string, pageIndex: number): string {
    return `${getApiBaseUrl()}/documents/${encodeURIComponent(documentId)}/preview/${pageIndex}`;
  },

  async downloadDocument(documentId: string, fileName: string): Promise<void> {
    const response = await fetch(`${getApiBaseUrl()}/documents/${encodeURIComponent(documentId)}/download`, {
      method: 'GET',
      credentials: 'include',
    });
    if (!response.ok) {
      throw new Error(`Download failed (${response.status})`);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
