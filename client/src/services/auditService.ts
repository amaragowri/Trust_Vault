import { apiRequest } from './api';
import type {
  AuditEntry,
  AuditVerificationResult,
  SecurityEvent,
  SecurityReportSummary,
  SeverityLevel,
} from '@/types';

export const auditService = {
  async listAuditLogs(params?: {
    action?: string;
    documentId?: string;
    actor?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }): Promise<{ entries: AuditEntry[]; total: number }> {
    const query = new URLSearchParams();
    if (params?.action) query.set('action', params.action);
    if (params?.documentId) query.set('documentId', params.documentId);
    if (params?.actor) query.set('actor', params.actor);
    if (params?.from) query.set('from', params.from);
    if (params?.to) query.set('to', params.to);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return apiRequest<{ entries: AuditEntry[]; total: number }>(`/audit${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },

  async verifyAuditChain(): Promise<AuditVerificationResult> {
    return apiRequest<AuditVerificationResult>('/audit/verify', {
      method: 'POST',
    });
  },

  async getLatestVerification(): Promise<AuditVerificationResult> {
    return apiRequest<AuditVerificationResult>('/audit/verify', {
      method: 'GET',
    });
  },

  async listSecurityEvents(params?: {
    search?: string;
    eventType?: string;
    severity?: SeverityLevel | 'all';
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }): Promise<{ events: SecurityEvent[]; total: number }> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.eventType) query.set('eventType', params.eventType);
    if (params?.severity && params.severity !== 'all') query.set('severity', params.severity);
    if (params?.from) query.set('from', params.from);
    if (params?.to) query.set('to', params.to);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return apiRequest<{ events: SecurityEvent[]; total: number }>(
      `/security/events${qs ? `?${qs}` : ''}`,
      { method: 'GET' }
    );
  },

  async getSecurityReport(params?: { from?: string; to?: string }): Promise<SecurityReportSummary> {
    const query = new URLSearchParams();
    if (params?.from) query.set('from', params.from);
    if (params?.to) query.set('to', params.to);
    const qs = query.toString();
    return apiRequest<SecurityReportSummary>(`/reports/security${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },
};
