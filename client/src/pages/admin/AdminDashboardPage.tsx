import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FileText,
  FolderLock,
  KeyRound,
  ScrollText,
  ShieldAlert,
  UserCog,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { Badge } from '@/components/common/Badge';
import { adminService } from '@/services/adminService';
import { ApiError } from '@/services/api';
import { formatBytes, formatDateTime } from '@/utils/format';

export const AdminDashboardPage: React.FC = () => {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => adminService.getAdminStats(),
  });

  return (
    <DashboardLayout title="Admin Dashboard" breadcrumbs={[{ label: 'Admin Dashboard' }]}>
      {isLoading ? (
        <Loading label="Loading administrator metrics..." />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : 'Unable to load admin dashboard.'}
          onRetry={() => void refetch()}
        />
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                label: 'Total Users',
                value: data.totalUsers,
                icon: <Users className="h-5 w-5 text-vault-primary" />,
              },
              {
                label: 'Total Documents',
                value: data.totalDocuments,
                icon: <FileText className="h-5 w-5 text-vault-secondary" />,
              },
              {
                label: 'Active Permissions',
                value: data.activePermissions,
                icon: <KeyRound className="h-5 w-5 text-vault-success" />,
              },
              {
                label: 'Security Events',
                value: data.totalSecurityEvents,
                icon: <ShieldAlert className="h-5 w-5 text-vault-warning" />,
              },
              {
                label: 'Failed Access Attempts',
                value: data.failedAccessAttempts,
                icon: <ShieldAlert className="h-5 w-5 text-vault-danger" />,
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-vault-border bg-vault-card p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-vault-muted">{card.label}</span>
                  {card.icon}
                </div>
                <p className="mt-3 text-2xl font-bold text-vault-text">{card.value}</p>
              </div>
            ))}
          </div>

          {/* Admin Quick Links */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Link
              to="/admin/users"
              className="rounded-xl border border-vault-border bg-vault-card p-5 hover:bg-vault-card-hover transition-colors flex items-center gap-4"
            >
              <UserCog className="h-6 w-6 text-vault-primary shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-vault-text">User Management</h2>
                <p className="text-xs text-vault-muted">Manage accounts, roles, and statuses</p>
              </div>
            </Link>
            <Link
              to="/security/events"
              className="rounded-xl border border-vault-border bg-vault-card p-5 hover:bg-vault-card-hover transition-colors flex items-center gap-4"
            >
              <ShieldAlert className="h-6 w-6 text-vault-danger shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-vault-text">Security Monitoring</h2>
                <p className="text-xs text-vault-muted">Inspect unauthorized access & violations</p>
              </div>
            </Link>
            <Link
              to="/reports"
              className="rounded-xl border border-vault-border bg-vault-card p-5 hover:bg-vault-card-hover transition-colors flex items-center gap-4"
            >
              <FolderLock className="h-6 w-6 text-vault-secondary shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-vault-text">Security Reports</h2>
                <p className="text-xs text-vault-muted">Export compliance and audit summaries</p>
              </div>
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* System Statistics */}
            <div className="rounded-xl border border-vault-border bg-vault-card p-6 space-y-4">
              <h2 className="text-base font-semibold text-vault-text">System Statistics</h2>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between border-b border-vault-border pb-2">
                  <dt className="text-vault-muted">Storage Used</dt>
                  <dd className="font-semibold text-vault-text">
                    {formatBytes(data.systemStats.storageUsedBytes)}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-vault-border pb-2">
                  <dt className="text-vault-muted">Audit Ledger Entries</dt>
                  <dd className="font-semibold text-vault-text">
                    {data.systemStats.auditEntriesCount}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-vault-muted">Active Sessions</dt>
                  <dd className="font-semibold text-vault-text">
                    {data.systemStats.activeSessionsCount}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Recent Activity */}
            <div className="lg:col-span-2 rounded-xl border border-vault-border bg-vault-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-vault-text">Recent System Activity</h2>
                <Link
                  to="/audit"
                  className="inline-flex items-center gap-1 text-xs font-medium text-vault-primary hover:underline"
                >
                  <ScrollText className="h-3.5 w-3.5" /> Full Audit Log
                </Link>
              </div>
              {data.recentActivity.length === 0 ? (
                <p className="text-sm text-vault-muted">No recent activity.</p>
              ) : (
                <ul className="divide-y divide-vault-border">
                  {data.recentActivity.map((entry) => (
                    <li key={entry.seq} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge variant="primary" className="uppercase">
                            {entry.action}
                          </Badge>
                          <span className="text-sm text-vault-text truncate">
                            {entry.actorEmail}
                          </span>
                        </div>
                        {entry.documentName && (
                          <p className="text-xs text-vault-muted mt-0.5 truncate">
                            {entry.documentName}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-vault-muted whitespace-nowrap">
                        {formatDateTime(entry.timestamp)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </DashboardLayout>
  );
};
