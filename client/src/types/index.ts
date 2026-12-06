export type UserRole = 'user' | 'admin';

export type AccountStatus = 'active' | 'inactive';

export type PermissionType = 'view' | 'download';

export type ShareStatus = 'active' | 'revoked';

export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';

export interface User {
  id: number | string;
  fullName: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface AuthSession {
  user: User;
  csrfToken?: string;
  expiresAt?: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  ownerId: number | string;
  ownerEmail: string;
  ownerName?: string;
  mimeType: string;
  sizeBytes: number;
  pageCount: number;
  uploadedAt: string;
  sharedCount: number;
  isShared: boolean;
  permission?: PermissionType;
  sharedAt?: string;
  accessStatus?: ShareStatus;
}

export interface DocumentDetail extends DocumentItem {
  shares: ShareRecord[];
  recentAudit: AuditEntry[];
}

export interface ShareRecord {
  id?: string;
  documentId: string;
  documentName?: string;
  recipientId: number | string;
  recipientEmail: string;
  recipientName?: string;
  permission: PermissionType;
  status: ShareStatus;
  sharedAt: string;
  updatedAt?: string;
}

export interface AuditEntry {
  seq: number;
  actorId: number | string;
  actorEmail: string;
  action: string;
  documentId?: string | null;
  documentName?: string | null;
  targetId?: number | string | null;
  targetEmail?: string | null;
  detail?: string | null;
  timestamp: string;
  status: 'success' | 'failure' | 'denied';
  integrityStatus?: 'verified' | 'failed' | 'unverified';
  previousHash: string;
  digest: string;
}

export interface AuditVerificationResult {
  totalEntries: number;
  verifiedEntries: number;
  integrityFailures: number;
  chainStatus: 'valid' | 'broken' | 'unverified';
  lastVerifiedAt: string;
  headHash: string;
  brokenSequences: number[];
  entries: AuditEntry[];
}

export interface SecurityEvent {
  id: string;
  eventType:
    | 'unauthorized_access'
    | 'failed_login'
    | 'permission_violation'
    | 'invalid_api_access'
    | 'suspicious_session';
  severity: SeverityLevel;
  actorEmail?: string | null;
  documentId?: string | null;
  documentName?: string | null;
  description: string;
  ipAddress?: string | null;
  timestamp: string;
}

export interface UserSessionInfo {
  id: string;
  isCurrent: boolean;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  status: 'active' | 'expired' | 'revoked';
  userAgent?: string;
}

export interface DashboardActivityPoint {
  date: string;
  uploads: number;
  views: number;
  downloads: number;
  shares: number;
}

export interface DashboardStats {
  totalDocuments: number;
  sharedDocuments: number;
  sharedWithMe: number;
  activePermissions: number;
  recentDocuments: DocumentItem[];
  recentActivity: AuditEntry[];
  securityEvents: SecurityEvent[];
  activityChart: DashboardActivityPoint[];
}

export interface AdminStats {
  totalUsers: number;
  totalDocuments: number;
  activePermissions: number;
  totalSecurityEvents: number;
  failedAccessAttempts: number;
  recentActivity: AuditEntry[];
  systemStats: {
    storageUsedBytes: number;
    auditEntriesCount: number;
    activeSessionsCount: number;
  };
}

export interface SecurityReportSummary {
  generatedAt: string;
  dateRange: {
    from?: string;
    to?: string;
  };
  sharingSummary: {
    totalShares: number;
    activeViewShares: number;
    activeDownloadShares: number;
    revokedShares: number;
  };
  userActivitySummary: {
    activeUsers: number;
    totalLogins: number;
    totalUploads: number;
  };
  documentAccessHistory: AuditEntry[];
  securityEventSummary: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  auditVerification: {
    chainStatus: 'valid' | 'broken' | 'unverified';
    totalEntries: number;
    integrityFailures: number;
  };
}

export interface SecuritySettings {
  securityNotifications: boolean;
  sessionTimeoutMinutes: number;
  supportsSessionTimeoutConfig: boolean;
  supportsOtherSessionRevocation: boolean;
}

export interface ApiErrorPayload {
  status: number;
  message: string;
  code?: string;
  details?: Record<string, unknown>;
}
