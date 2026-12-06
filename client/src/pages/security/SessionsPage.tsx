import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, LogOut, ShieldOff } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { userService } from '@/services/userService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import { formatDateTime } from '@/utils/format';

export const SessionsPage: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [confirmRevokeOthers, setConfirmRevokeOthers] = useState(false);

  const { data: sessions, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => userService.listSessions(),
  });

  const revokeOthersMutation = useMutation({
    mutationFn: () => userService.revokeOtherSessions(),
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: 'Other sessions revoked',
        description: 'All other active sessions have been terminated.',
      });
      setConfirmRevokeOthers(false);
      void queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Action failed',
        description:
          err instanceof ApiError ? err.message : 'Unable to revoke other sessions.',
      });
    },
  });

  const handleLogoutCurrent = async () => {
    await logout();
    navigate('/login');
  };

  const hasOtherActiveSessions = (sessions || []).some((s) => !s.isCurrent && s.status === 'active');

  return (
    <DashboardLayout
      title="Session Management"
      breadcrumbs={[{ label: 'Security', to: '/security' }, { label: 'Sessions' }]}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-vault-border bg-vault-card p-5">
          <div>
            <h2 className="text-base font-semibold text-vault-text">Active Server Sessions</h2>
            <p className="mt-1 text-sm text-vault-muted">
              Review your authenticated sessions and revoke any unrecognized access.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {hasOtherActiveSessions && (
              <Button
                variant="outline"
                onClick={() => setConfirmRevokeOthers(true)}
                leftIcon={<ShieldOff className="h-4 w-4" />}
              >
                Revoke Other Sessions
              </Button>
            )}
            <Button
              variant="danger"
              onClick={() => void handleLogoutCurrent()}
              leftIcon={<LogOut className="h-4 w-4" />}
            >
              Logout Current Session
            </Button>
          </div>
        </div>

        {isLoading ? (
          <Loading label="Loading active sessions..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiError ? error.message : 'Unable to load sessions.'}
            onRetry={() => void refetch()}
          />
        ) : !sessions || sessions.length === 0 ? (
          <EmptyState
            icon={<Activity className="h-6 w-6" />}
            title="No sessions found"
            description="No active session records were returned by the server."
          />
        ) : (
          <div className="grid gap-4">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="rounded-xl border border-vault-border bg-vault-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold text-vault-text">
                      {session.isCurrent ? 'Current Session' : 'Authenticated Session'}
                    </span>
                    <Badge variant={session.status === 'active' ? 'success' : 'default'}>
                      {session.status}
                    </Badge>
                    {session.isCurrent && <Badge variant="primary">This Device</Badge>}
                  </div>
                  <p className="text-xs text-vault-muted">
                    Created: {formatDateTime(session.createdAt)} · Last activity:{' '}
                    {formatDateTime(session.lastActivityAt)}
                  </p>
                  <p className="text-xs text-vault-muted">
                    Expires: {formatDateTime(session.expiresAt)}
                    {session.userAgent ? ` · ${session.userAgent}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirmRevokeOthers}
        onClose={() => setConfirmRevokeOthers(false)}
        onConfirm={() => revokeOthersMutation.mutate()}
        title="Revoke other sessions"
        message="This will immediately sign out all other active sessions for your account. Your current session will remain active."
        confirmLabel="Revoke other sessions"
        isLoading={revokeOthersMutation.isPending}
      />
    </DashboardLayout>
  );
};
