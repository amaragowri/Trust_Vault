import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, FileCheck2, RefreshCw, ShieldAlert } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { auditService } from '@/services/auditService';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import type { AuditEntry } from '@/types';
import { formatDateTime } from '@/utils/format';

export const AuditVerificationPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['audit-verification'],
    queryFn: () => auditService.getLatestVerification(),
  });

  const verifyMutation = useMutation({
    mutationFn: () => auditService.verifyAuditChain(),
    onSuccess: (result) => {
      queryClient.setQueryData(['audit-verification'], result);
      showToast({
        variant: result.chainStatus === 'valid' ? 'success' : 'error',
        title:
          result.chainStatus === 'valid'
            ? 'Audit chain verified'
            : 'Audit integrity failure detected',
        description: `Checked ${result.totalEntries} entries with ${result.integrityFailures} failures.`,
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Verification failed',
        description: err instanceof ApiError ? err.message : 'Unable to run audit verification.',
      });
    },
  });

  const columns: Column<AuditEntry>[] = [
    {
      key: 'seq',
      header: 'Sequence',
      render: (entry) => <span className="font-mono text-xs font-semibold">#{entry.seq}</span>,
    },
    {
      key: 'action',
      header: 'Event',
      render: (entry) => (
        <div>
          <span className="text-sm font-medium capitalize text-vault-text">{entry.action}</span>
          <p className="text-xs text-vault-muted">{entry.actorEmail}</p>
        </div>
      ),
    },
    {
      key: 'previousHash',
      header: 'Previous Hash',
      render: (entry) => (
        <span className="font-mono text-xs text-vault-muted block max-w-[180px] truncate" title={entry.previousHash}>
          {entry.previousHash}
        </span>
      ),
    },
    {
      key: 'digest',
      header: 'Current Hash',
      render: (entry) => (
        <span className="font-mono text-xs text-vault-text block max-w-[180px] truncate" title={entry.digest}>
          {entry.digest}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Chain Status',
      render: (entry) => {
        const broken = data?.brokenSequences.includes(entry.seq) || entry.integrityStatus === 'failed';
        return (
          <Badge variant={broken ? 'danger' : 'success'}>
            {broken ? 'Broken Link' : 'Verified'}
          </Badge>
        );
      },
    },
  ];

  return (
    <DashboardLayout
      title="Audit Integrity Verification"
      breadcrumbs={[
        { label: 'Audit Logs', to: '/audit' },
        { label: 'Integrity Verification' },
      ]}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-vault-border bg-vault-card p-5">
          <div>
            <h2 className="text-base font-semibold text-vault-text">
              Cryptographic Hash Chain Verification
            </h2>
            <p className="mt-1 text-sm text-vault-muted">
              Recomputes HMAC-SHA256 digests from GENESIS to verify sequential ledger integrity.
            </p>
          </div>
          <Button
            onClick={() => verifyMutation.mutate()}
            isLoading={verifyMutation.isPending}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Verify Audit Chain
          </Button>
        </div>

        {isLoading ? (
          <Loading label="Loading verification status..." />
        ) : isError ? (
          <ErrorState
            message={
              error instanceof ApiError
                ? error.message
                : 'Unable to fetch audit verification status.'
            }
            onRetry={() => void refetch()}
          />
        ) : data ? (
          <>
            {data.chainStatus === 'broken' && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-vault-danger/40 bg-vault-danger/10 p-4 text-vault-danger"
              >
                <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold">Broken Hash Chain Alert</h3>
                  <p className="text-xs mt-1">
                    Integrity mismatch detected at sequence(s):{' '}
                    {data.brokenSequences.length > 0 ? data.brokenSequences.join(', ') : 'Unknown'}.
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-xl border border-vault-border bg-vault-card p-4">
                <span className="text-xs text-vault-muted">Total Audit Entries</span>
                <p className="mt-2 text-2xl font-bold text-vault-text">{data.totalEntries}</p>
              </div>
              <div className="rounded-xl border border-vault-border bg-vault-card p-4">
                <span className="text-xs text-vault-muted">Verified Entries</span>
                <p className="mt-2 text-2xl font-bold text-vault-success">{data.verifiedEntries}</p>
              </div>
              <div className="rounded-xl border border-vault-border bg-vault-card p-4">
                <span className="text-xs text-vault-muted">Integrity Failures</span>
                <p
                  className={`mt-2 text-2xl font-bold ${
                    data.integrityFailures > 0 ? 'text-vault-danger' : 'text-vault-text'
                  }`}
                >
                  {data.integrityFailures}
                </p>
              </div>
              <div className="rounded-xl border border-vault-border bg-vault-card p-4">
                <span className="text-xs text-vault-muted">Hash Chain Status</span>
                <div className="mt-2">
                  <Badge
                    variant={
                      data.chainStatus === 'valid'
                        ? 'success'
                        : data.chainStatus === 'broken'
                        ? 'danger'
                        : 'warning'
                    }
                  >
                    {data.chainStatus === 'valid' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                    {data.chainStatus.toUpperCase()}
                  </Badge>
                </div>
              </div>
              <div className="rounded-xl border border-vault-border bg-vault-card p-4">
                <span className="text-xs text-vault-muted">Last Verification</span>
                <p className="mt-2 text-sm font-semibold text-vault-text">
                  {formatDateTime(data.lastVerifiedAt)}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-vault-border bg-vault-card p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-vault-muted min-w-0">
                <FileCheck2 className="h-4 w-4 text-vault-primary shrink-0" />
                <span>Head Digest:</span>
                <code className="font-mono text-vault-text truncate">{data.headHash || 'GENESIS'}</code>
              </div>
            </div>

            <DataTable
              columns={columns}
              data={data.entries}
              keyExtractor={(entry) => entry.seq}
            />
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
};
