import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScrollText } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SearchBar } from '@/components/common/SearchBar';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { Badge } from '@/components/common/Badge';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { auditService } from '@/services/auditService';
import { ApiError } from '@/services/api';
import type { AuditEntry } from '@/types';
import { formatDateTime } from '@/utils/format';

export const AuditLogsPage: React.FC = () => {
  const [actorFilter, setActorFilter] = useState('');
  const [documentFilter, setDocumentFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      'audit-logs',
      { actorFilter, documentFilter, actionFilter, fromDate, toDate, page, pageSize },
    ],
    queryFn: () =>
      auditService.listAuditLogs({
        actor: actorFilter || undefined,
        documentId: documentFilter || undefined,
        action: actionFilter || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        limit: pageSize,
      }),
  });

  const columns: Column<AuditEntry>[] = [
    {
      key: 'seq',
      header: 'Seq',
      render: (entry) => <span className="font-mono text-xs text-vault-muted">#{entry.seq}</span>,
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (entry) => <span className="font-medium text-vault-text">{entry.actorEmail}</span>,
    },
    {
      key: 'action',
      header: 'Action',
      render: (entry) => (
        <Badge variant="primary" className="uppercase">
          {entry.action}
        </Badge>
      ),
    },
    {
      key: 'document',
      header: 'Document',
      render: (entry) => (
        <span className="text-vault-muted truncate block max-w-[180px]">
          {entry.documentName || entry.documentId || '—'}
        </span>
      ),
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (entry) => (
        <span className="text-vault-muted whitespace-nowrap">
          {formatDateTime(entry.timestamp)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Event Status',
      render: (entry) => (
        <Badge variant={entry.status === 'success' ? 'success' : 'danger'}>{entry.status}</Badge>
      ),
    },
    {
      key: 'integrity',
      header: 'Integrity Status',
      render: (entry) => (
        <Badge
          variant={
            entry.integrityStatus === 'verified'
              ? 'success'
              : entry.integrityStatus === 'failed'
              ? 'danger'
              : 'default'
          }
        >
          {entry.integrityStatus || 'unverified'}
        </Badge>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Security Audit Logs"
      breadcrumbs={[{ label: 'Security', to: '/security' }, { label: 'Audit Logs' }]}
    >
      <div className="space-y-6">
        <div className="rounded-xl border border-vault-border bg-vault-card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchBar
            value={actorFilter}
            onChange={(val) => {
              setActorFilter(val);
              setPage(1);
            }}
            placeholder="Filter by user email..."
          />
          <SearchBar
            value={documentFilter}
            onChange={(val) => {
              setDocumentFilter(val);
              setPage(1);
            }}
            placeholder="Filter by document ID..."
          />
          <select
            aria-label="Filter by action type"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-vault-border bg-vault-bg px-3 py-2 text-sm text-vault-text"
          >
            <option value="">All actions</option>
            <option value="login">Login</option>
            <option value="upload">Upload</option>
            <option value="view">View</option>
            <option value="download">Download</option>
            <option value="share">Share</option>
            <option value="revoke">Revoke</option>
            <option value="delete">Delete</option>
          </select>
          <input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-vault-border bg-vault-bg px-3 py-2 text-sm text-vault-text"
          />
          <input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-vault-border bg-vault-bg px-3 py-2 text-sm text-vault-text"
          />
        </div>

        <p className="text-xs text-vault-muted">
          Audit logs are strictly read-only and append-only. Modification or deletion is disabled.
        </p>

        {isLoading ? (
          <Loading label="Loading audit records..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiError ? error.message : 'Unable to load audit logs.'}
            onRetry={() => void refetch()}
          />
        ) : !data || data.entries.length === 0 ? (
          <EmptyState
            icon={<ScrollText className="h-6 w-6" />}
            title="No audit entries found"
            description="No immutable audit events match your current filters."
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={data.entries}
              keyExtractor={(entry) => entry.seq}
            />
            <Pagination
              currentPage={page}
              totalItems={data.total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
