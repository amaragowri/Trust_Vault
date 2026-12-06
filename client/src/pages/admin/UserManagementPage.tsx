import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, UserCheck, UserCog, UserX } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SearchBar } from '@/components/common/SearchBar';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { adminService } from '@/services/adminService';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import type { AccountStatus, User, UserRole } from '@/types';
import { formatDate, formatDateTime } from '@/utils/format';

export const UserManagementPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [statusTarget, setStatusTarget] = useState<{
    user: User;
    nextStatus: AccountStatus;
  } | null>(null);
  const pageSize = 12;

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin-users', { search, roleFilter, statusFilter, page, pageSize }],
    queryFn: () =>
      adminService.listUsers({
        search: search || undefined,
        role: roleFilter,
        status: statusFilter,
        page,
        limit: pageSize,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ userId, status }: { userId: number | string; status: AccountStatus }) =>
      adminService.updateUserStatus(userId, status),
    onSuccess: (updated) => {
      showToast({
        variant: 'success',
        title: `Account ${updated.status === 'active' ? 'activated' : 'deactivated'}`,
        description: `${updated.email} is now ${updated.status}.`,
      });
      setStatusTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Status update failed',
        description: err instanceof ApiError ? err.message : 'Unable to update user status.',
      });
    },
  });

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div>
          <p className="font-medium text-vault-text">{u.fullName}</p>
          <p className="text-xs text-vault-muted">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <Badge variant={u.role === 'admin' ? 'secondary' : 'primary'}>
          {u.role.toUpperCase()}
        </Badge>
      ),
    },
    {
      key: 'status',
      header: 'Account Status',
      render: (u) => (
        <Badge variant={u.status === 'active' ? 'success' : 'danger'}>{u.status}</Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (u) => <span className="text-vault-muted">{formatDate(u.createdAt)}</span>,
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      render: (u) => <span className="text-vault-muted">{formatDateTime(u.lastLoginAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedUser(u)}
            aria-label={`Inspect ${u.email}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          {u.status === 'active' ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setStatusTarget({ user: u, nextStatus: 'inactive' })}
              leftIcon={<UserX className="h-3.5 w-3.5" />}
            >
              Deactivate
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStatusTarget({ user: u, nextStatus: 'active' })}
              leftIcon={<UserCheck className="h-3.5 w-3.5" />}
            >
              Activate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="User Management"
      breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Users' }]}
    >
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search users by name or email..."
            className="w-full md:max-w-sm"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as UserRole | 'all');
                setPage(1);
              }}
              className="rounded-lg border border-vault-border bg-vault-card px-3 py-2 text-sm text-vault-text"
            >
              <option value="all">All roles</option>
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>

            <select
              aria-label="Filter by account status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as AccountStatus | 'all');
                setPage(1);
              }}
              className="rounded-lg border border-vault-border bg-vault-card px-3 py-2 text-sm text-vault-text"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <Loading label="Loading users..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiError ? error.message : 'Unable to load users.'}
            onRetry={() => void refetch()}
          />
        ) : !data || data.users.length === 0 ? (
          <EmptyState
            icon={<UserCog className="h-6 w-6" />}
            title="No users found"
            description="No user accounts match your current search or filters."
          />
        ) : (
          <>
            <DataTable columns={columns} data={data.users} keyExtractor={(u) => u.id} />
            <Pagination
              currentPage={page}
              totalItems={data.total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title="User Details"
      >
        {selectedUser && (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Full Name</dt>
              <dd className="font-medium text-vault-text">{selectedUser.fullName}</dd>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Email</dt>
              <dd className="text-vault-text">{selectedUser.email}</dd>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Role</dt>
              <dd className="uppercase text-vault-text">{selectedUser.role}</dd>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Status</dt>
              <dd>
                <Badge variant={selectedUser.status === 'active' ? 'success' : 'danger'}>
                  {selectedUser.status}
                </Badge>
              </dd>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <dt className="text-vault-muted">Created</dt>
              <dd className="text-vault-text">{formatDateTime(selectedUser.createdAt)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-vault-muted">Last Login</dt>
              <dd className="text-vault-text">{formatDateTime(selectedUser.lastLoginAt)}</dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={() =>
          statusTarget &&
          statusMutation.mutate({
            userId: statusTarget.user.id,
            status: statusTarget.nextStatus,
          })
        }
        title={statusTarget?.nextStatus === 'inactive' ? 'Deactivate user' : 'Activate user'}
        message={`Are you sure you want to ${
          statusTarget?.nextStatus === 'inactive' ? 'deactivate' : 'activate'
        } ${statusTarget?.user.email}?`}
        confirmLabel={statusTarget?.nextStatus === 'inactive' ? 'Deactivate' : 'Activate'}
        variant={statusTarget?.nextStatus === 'inactive' ? 'danger' : 'primary'}
        isLoading={statusMutation.isPending}
      />
    </DashboardLayout>
  );
};
