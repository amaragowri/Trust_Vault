import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, ShieldOff } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SearchBar } from '@/components/common/SearchBar';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { sharingService } from '@/services/sharingService';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import type { PermissionType, ShareRecord, ShareStatus } from '@/types';
import { formatDateTime } from '@/utils/format';

export const PermissionManagementPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ShareStatus | 'all'>('all');
  const [permissionFilter, setPermissionFilter] = useState<PermissionType | 'all'>('all');
  const [page, setPage] = useState(1);
  const [revokeTarget, setRevokeTarget] = useState<ShareRecord | null>(null);
  const pageSize = 10;

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['permissions', { search, statusFilter, permissionFilter, page, pageSize }],
    queryFn: () =>
      sharingService.listAllPermissions({
        search: search || undefined,
        status: statusFilter,
        permission: permissionFilter,
        page,
        limit: pageSize,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      documentId,
      email,
      permission,
    }: {
      documentId: string;
      email: string;
      permission: PermissionType;
    }) => sharingService.updatePermission(documentId, email, { permission }),
    onSuccess: (updated) => {
      showToast({
        variant: 'success',
        title: 'Permission updated',
        description: `${updated.recipientEmail} set to ${updated.permission.toUpperCase()}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['permissions'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : 'Unable to update permission.',
      });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: ({ documentId, email }: { documentId: string; email: string }) =>
      sharingService.revokeAccess(documentId, email),
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: 'Permission revoked',
        description: `Access revoked for ${revokeTarget?.recipientEmail}.`,
      });
      setRevokeTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['permissions'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Revocation failed',
        description: err instanceof ApiError ? err.message : 'Unable to revoke permission.',
      });
    },
  });

  const columns: Column<ShareRecord>[] = [
    {
      key: 'user',
      header: 'User',
      render: (rec) => <span className="font-medium text-vault-text">{rec.recipientEmail}</span>,
    },
    {
      key: 'document',
      header: 'Document',
      render: (rec) => (
        <Link
          to={`/documents/${rec.documentId}`}
          className="text-vault-primary hover:underline truncate block max-w-[200px]"
        >
          {rec.documentName || rec.documentId}
        </Link>
      ),
    },
    {
      key: 'permission',
      header: 'Permission Type',
      render: (rec) =>
        rec.status === 'active' ? (
          <select
            aria-label={`Permission for ${rec.recipientEmail}`}
            value={rec.permission}
            onChange={(e) =>
              updateMutation.mutate({
                documentId: rec.documentId,
                email: rec.recipientEmail,
                permission: e.target.value as PermissionType,
              })
            }
            className="rounded-md border border-vault-border bg-vault-bg px-2 py-1 text-xs font-medium text-vault-text"
          >
            <option value="view">VIEW</option>
            <option value="download">DOWNLOAD</option>
          </select>
        ) : (
          <Badge variant="default">{rec.permission.toUpperCase()}</Badge>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (rec) => (
        <Badge variant={rec.status === 'active' ? 'success' : 'danger'}>
          {rec.status === 'active' ? 'Active' : 'Revoked'}
        </Badge>
      ),
    },
    {
      key: 'sharedAt',
      header: 'Shared Date',
      render: (rec) => <span className="text-vault-muted">{formatDateTime(rec.sharedAt)}</span>,
    },
    {
      key: 'updatedAt',
      header: 'Updated Date',
      render: (rec) => (
        <span className="text-vault-muted">{formatDateTime(rec.updatedAt || rec.sharedAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (rec) =>
        rec.status === 'active' ? (
          <Button
            variant="danger"
            size="sm"
            onClick={() => setRevokeTarget(rec)}
            leftIcon={<ShieldOff className="h-3.5 w-3.5" />}
          >
            Revoke
          </Button>
        ) : (
          <span className="text-xs text-vault-muted">—</span>
        ),
    },
  ];

  return (
    <DashboardLayout
      title="Permission Management"
      breadcrumbs={[{ label: 'Security', to: '/security' }, { label: 'Permissions' }]}
    >
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by user email or document..."
            className="w-full md:max-w-sm"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ShareStatus | 'all');
                setPage(1);
              }}
              className="rounded-lg border border-vault-border bg-vault-card px-3 py-2 text-sm text-vault-text"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="revoked">Revoked</option>
            </select>

            <select
              aria-label="Filter by permission type"
              value={permissionFilter}
              onChange={(e) => {
                setPermissionFilter(e.target.value as PermissionType | 'all');
                setPage(1);
              }}
              className="rounded-lg border border-vault-border bg-vault-card px-3 py-2 text-sm text-vault-text"
            >
              <option value="all">All permissions</option>
              <option value="view">VIEW</option>
              <option value="download">DOWNLOAD</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <Loading label="Loading permission records..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiError ? error.message : 'Unable to load permissions.'}
            onRetry={() => void refetch()}
          />
        ) : !data || data.permissions.length === 0 ? (
          <EmptyState
            icon={<KeyRound className="h-6 w-6" />}
            title="No permission records found"
            description="Share a document with a colleague to manage permissions here."
          />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={data.permissions}
              keyExtractor={(rec) => rec.id || `${rec.documentId}-${rec.recipientEmail}`}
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

      <ConfirmDialog
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() =>
          revokeTarget &&
          revokeMutation.mutate({
            documentId: revokeTarget.documentId,
            email: revokeTarget.recipientEmail,
          })
        }
        title="Revoke permission"
        message={`Revoke ${revokeTarget?.recipientEmail}'s access to "${revokeTarget?.documentName || revokeTarget?.documentId}"?`}
        confirmLabel="Revoke"
        isLoading={revokeMutation.isPending}
      />
    </DashboardLayout>
  );
};
