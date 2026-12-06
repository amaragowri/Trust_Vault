import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileCheck2, FolderLock } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { auditService } from '@/services/auditService';
import { ApiError } from '@/services/api';
import type { AuditEntry } from '@/types';
import { downloadCsv, formatDateTime } from '@/utils/format';

export const SecurityReportsPage: React.FC = () => {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['security-report', { fromDate, toDate }],
    queryFn: () =>
      auditService.getSecurityReport({
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
  });

  const handleExportCsv = () => {
    if (!data) return;
    downloadCsv(
      `trustvault-security-report-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Seq', 'Actor', 'Action', 'Document', 'Status', 'Timestamp', 'Digest'],
      data.documentAccessHistory.map((entry) => [
        entry.seq,
        entry.actorEmail,
        entry.action,
        entry.documentName || entry.documentId || '',
        entry.status,
        entry.timestamp,
        entry.digest,
      ])
    );
  };

  const columns: Column<AuditEntry>[] = [
    {
      key: 'seq',
      header: 'Seq',
      render: (e) => <span className="font-mono text-xs">#{e.seq}</span>,
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (e) => <span className="text-vault-text">{e.actorEmail}</span>,
    },
    {
      key: 'action',
      header: 'Action',
      render: (e) => (
        <Badge variant="primary" className="uppercase">
          {e.action}
        </Badge>
      ),
    },
    {
      key: 'document',
      header: 'Document',
      render: (e) => <span className="text-vault-muted">{e.documentName || e.documentId || '—'}</span>,
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (e) => <span className="text-vault-muted">{formatDateTime(e.timestamp)}</span>,
    },
  ];

  return (
    <DashboardLayout
      title="Security Reports"
      breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Security Reports' }]}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-vault-border bg-vault-card p-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="report-from" className="text-xs text-vault-muted">
                From
              </label>
              <input
                id="report-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="rounded-lg border border-vault-border bg-vault-bg px-3 py-1.5 text-sm text-vault-text"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="report-to" className="text-xs text-vault-muted">
                To
              </label>
              <input
                id="report-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="rounded-lg border border-vault-border bg-vault-bg px-3 py-1.5 text-sm text-vault-text"
              />
            </div>
          </div>

          <Button
            onClick={handleExportCsv}
            disabled={!data}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Export CSV
          </Button>
        </div>

        {isLoading ? (
          <Loading label="Generating security report..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiError ? error.message : 'Unable to load security report.'}
            onRetry={() => void refetch()}
          />
        ) : data ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-vault-border bg-vault-card p-5">
                <span className="text-xs text-vault-muted">Document Sharing Summary</span>
                <p className="mt-2 text-2xl font-bold text-vault-text">
                  {data.sharingSummary.totalShares}
                </p>
                <p className="mt-1 text-xs text-vault-muted">
                  {data.sharingSummary.activeViewShares} view ·{' '}
                  {data.sharingSummary.activeDownloadShares} download ·{' '}
                  {data.sharingSummary.revokedShares} revoked
                </p>
              </div>

              <div className="rounded-xl border border-vault-border bg-vault-card p-5">
                <span className="text-xs text-vault-muted">User Activity</span>
                <p className="mt-2 text-2xl font-bold text-vault-text">
                  {data.userActivitySummary.activeUsers}
                </p>
                <p className="mt-1 text-xs text-vault-muted">
                  {data.userActivitySummary.totalLogins} logins ·{' '}
                  {data.userActivitySummary.totalUploads} uploads
                </p>
              </div>

              <div className="rounded-xl border border-vault-border bg-vault-card p-5">
                <span className="text-xs text-vault-muted">Security Event Summary</span>
                <p className="mt-2 text-2xl font-bold text-vault-text">
                  {data.securityEventSummary.total}
                </p>
                <p className="mt-1 text-xs text-vault-muted">
                  {data.securityEventSummary.critical} critical ·{' '}
                  {data.securityEventSummary.high} high
                </p>
              </div>

              <div className="rounded-xl border border-vault-border bg-vault-card p-5">
                <span className="text-xs text-vault-muted">Audit Verification</span>
                <div className="mt-2 flex items-center gap-2">
                  <FileCheck2 className="h-5 w-5 text-vault-primary" />
                  <Badge
                    variant={
                      data.auditVerification.chainStatus === 'valid'
                        ? 'success'
                        : data.auditVerification.chainStatus === 'broken'
                        ? 'danger'
                        : 'warning'
                    }
                  >
                    {data.auditVerification.chainStatus.toUpperCase()}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-vault-muted">
                  {data.auditVerification.totalEntries} entries ·{' '}
                  {data.auditVerification.integrityFailures} failures
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <FolderLock className="h-4 w-4 text-vault-primary" />
                <h2 className="text-base font-semibold text-vault-text">Document Access History</h2>
              </div>
              <DataTable
                columns={columns}
                data={data.documentAccessHistory}
                keyExtractor={(e) => e.seq}
              />
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
};
