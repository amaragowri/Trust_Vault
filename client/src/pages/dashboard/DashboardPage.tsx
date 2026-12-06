import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  FileCheck2,
  FileText,
  KeyRound,
  Share2,
  ShieldAlert,
  Upload,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { documentService } from '@/services/documentService';
import { ApiError } from '@/services/api';
import { formatBytes, formatDateTime } from '@/utils/format';

export const DashboardPage: React.FC = () => {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => documentService.getDashboardStats(),
  });

  return (
    <DashboardLayout title="Dashboard" breadcrumbs={[{ label: 'Dashboard' }]}>
      {isLoading ? (
        <Loading label="Loading dashboard metrics..." />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : 'Failed to load dashboard data.'}
          onRetry={() => void refetch()}
        />
      ) : data ? (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: 'Total Documents',
                value: data.totalDocuments,
                icon: <FileText className="h-5 w-5 text-vault-primary" />,
                to: '/documents',
              },
              {
                label: 'Shared Documents',
                value: data.sharedDocuments,
                icon: <Share2 className="h-5 w-5 text-vault-secondary" />,
                to: '/permissions',
              },
              {
                label: 'Shared With Me',
                value: data.sharedWithMe,
                icon: <Users className="h-5 w-5 text-vault-success" />,
                to: '/shared',
              },
              {
                label: 'Active Permissions',
                value: data.activePermissions,
                icon: <KeyRound className="h-5 w-5 text-vault-warning" />,
                to: '/permissions',
              },
            ].map((stat) => (
              <Link
                key={stat.label}
                to={stat.to}
                className="rounded-xl border border-vault-border bg-vault-card p-5 transition-colors hover:bg-vault-card-hover"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-vault-muted">{stat.label}</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-vault-bg border border-vault-border">
                    {stat.icon}
                  </div>
                </div>
                <p className="mt-3 text-3xl font-bold text-vault-text">{stat.value}</p>
              </Link>
            ))}
          </div>

          {/* Quick Actions & Quick Upload */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-vault-border bg-vault-card p-5 lg:col-span-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-vault-text">Quick Upload</h2>
                <p className="mt-1 text-sm text-vault-muted">
                  Upload a private PDF document (up to 12 MB and 100 pages).
                </p>
              </div>
              <Link to="/documents/upload">
                <Button leftIcon={<Upload className="h-4 w-4" />}>Upload PDF</Button>
              </Link>
            </div>

            <div className="rounded-xl border border-vault-border bg-vault-card p-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-vault-text">Audit Integrity</h2>
                <p className="mt-1 text-xs text-vault-muted">Verify HMAC-SHA256 ledger</p>
              </div>
              <Link to="/audit/verify">
                <Button variant="outline" size="sm" leftIcon={<FileCheck2 className="h-4 w-4" />}>
                  Verify
                </Button>
              </Link>
            </div>
          </div>

          {/* Activity Chart & Sharing Overview */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-vault-border bg-vault-card p-5 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-vault-text">Document Activity</h2>
                  <p className="text-xs text-vault-muted">
                    Uploads, views, downloads, and shares over time
                  </p>
                </div>
                <Activity className="h-4 w-4 text-vault-muted" />
              </div>

              {data.activityChart.length === 0 ? (
                <EmptyState
                  title="No activity recorded yet"
                  description="Document uploads, views, downloads, and shares will appear here once recorded."
                />
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.activityChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#263449" />
                      <XAxis dataKey="date" stroke="#94A3B8" fontSize={12} />
                      <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#162338',
                          borderColor: '#263449',
                          color: '#F8FAFC',
                          borderRadius: '8px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="views"
                        stroke="#3B82F6"
                        fill="#3B82F6"
                        fillOpacity={0.2}
                        name="Views"
                      />
                      <Area
                        type="monotone"
                        dataKey="downloads"
                        stroke="#8B5CF6"
                        fill="#8B5CF6"
                        fillOpacity={0.2}
                        name="Downloads"
                      />
                      <Area
                        type="monotone"
                        dataKey="uploads"
                        stroke="#22C55E"
                        fill="#22C55E"
                        fillOpacity={0.15}
                        name="Uploads"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-vault-border bg-vault-card p-5 flex flex-col justify-between">
              <div>
                <h2 className="text-base font-semibold text-vault-text">Sharing Overview</h2>
                <p className="mt-1 text-xs text-vault-muted">
                  Summary of your controlled document access
                </p>
                <div className="mt-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-vault-border pb-3">
                    <span className="text-sm text-vault-muted">Private Documents</span>
                    <span className="text-sm font-semibold text-vault-text">
                      {Math.max(0, data.totalDocuments - data.sharedDocuments)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-vault-border pb-3">
                    <span className="text-sm text-vault-muted">Shared by You</span>
                    <span className="text-sm font-semibold text-vault-text">
                      {data.sharedDocuments}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-vault-border pb-3">
                    <span className="text-sm text-vault-muted">Shared With You</span>
                    <span className="text-sm font-semibold text-vault-text">
                      {data.sharedWithMe}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-vault-muted">Active Grants</span>
                    <Badge variant="primary">{data.activePermissions} active</Badge>
                  </div>
                </div>
              </div>
              <Link
                to="/permissions"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-vault-primary hover:underline"
              >
                Manage all permissions
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Recent Documents, Recent Activity, Security Events */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Documents */}
            <div className="rounded-xl border border-vault-border bg-vault-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-vault-text">Recent Documents</h2>
                <Link to="/documents" className="text-xs font-medium text-vault-primary hover:underline">
                  View all
                </Link>
              </div>
              {data.recentDocuments.length === 0 ? (
                <p className="text-sm text-vault-muted py-6 text-center">No documents uploaded yet.</p>
              ) : (
                <ul className="divide-y divide-vault-border">
                  {data.recentDocuments.slice(0, 5).map((doc) => (
                    <li key={doc.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/documents/${doc.id}`}
                          className="text-sm font-medium text-vault-text hover:text-vault-primary truncate block"
                        >
                          {doc.name}
                        </Link>
                        <p className="text-xs text-vault-muted">
                          {formatBytes(doc.sizeBytes)} · {doc.pageCount} pages
                        </p>
                      </div>
                      <Badge variant={doc.isShared ? 'primary' : 'default'}>
                        {doc.isShared ? 'Shared' : 'Private'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recent Activity */}
            <div className="rounded-xl border border-vault-border bg-vault-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-vault-text">Recent Activity</h2>
                <Link to="/audit" className="text-xs font-medium text-vault-primary hover:underline">
                  Audit log
                </Link>
              </div>
              {data.recentActivity.length === 0 ? (
                <p className="text-sm text-vault-muted py-6 text-center">No recent activity.</p>
              ) : (
                <ul className="divide-y divide-vault-border">
                  {data.recentActivity.slice(0, 5).map((entry) => (
                    <li key={entry.seq} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-vault-text capitalize">
                          {entry.action}
                        </span>
                        <span className="text-[11px] text-vault-muted">
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs text-vault-muted truncate mt-0.5">
                        {entry.actorEmail}
                        {entry.documentName ? ` · ${entry.documentName}` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Security Events */}
            <div className="rounded-xl border border-vault-border bg-vault-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-vault-text">Security Events</h2>
                <Link
                  to="/security/events"
                  className="text-xs font-medium text-vault-primary hover:underline"
                >
                  View all
                </Link>
              </div>
              {data.securityEvents.length === 0 ? (
                <div className="py-6 text-center">
                  <ShieldAlert className="h-6 w-6 text-vault-success mx-auto mb-2" />
                  <p className="text-sm text-vault-muted">No security alerts recorded.</p>
                </div>
              ) : (
                <ul className="divide-y divide-vault-border">
                  {data.securityEvents.slice(0, 5).map((evt) => (
                    <li key={evt.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-vault-text truncate">
                          {evt.description}
                        </span>
                        <Badge
                          variant={
                            evt.severity === 'critical' || evt.severity === 'high'
                              ? 'danger'
                              : evt.severity === 'medium'
                              ? 'warning'
                              : 'default'
                          }
                        >
                          {evt.severity}
                        </Badge>
                      </div>
                      <p className="text-xs text-vault-muted mt-0.5">
                        {formatDateTime(evt.timestamp)}
                      </p>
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
