import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, KeyRound, Mail, Search, ShieldOff, UserCheck, UserPlus } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { documentService } from '@/services/documentService';
import { sharingService } from '@/services/sharingService';
import { authService } from '@/services/authService';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import type { PermissionType, ShareRecord } from '@/types';
import { formatDateTime } from '@/utils/format';

const grantSchema = z.object({
  email: z.string().trim().email('Enter a valid recipient email').max(254),
  permission: z.enum(['view', 'download']),
});

type GrantFormValues = z.infer<typeof grantSchema>;

export const ManageAccessPage: React.FC = () => {
  const { documentId = '' } = useParams<{ documentId: string }>();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [lookupResult, setLookupResult] = useState<{ id: number | string; email: string; fullName: string } | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<ShareRecord | null>(null);

  const { data: doc, isLoading: docLoading } = useQuery({
    queryKey: ['document-detail', documentId],
    queryFn: () => documentService.getDocumentDetail(documentId),
    enabled: Boolean(documentId),
  });

  const {
    data: shares,
    isLoading: sharesLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['document-shares', documentId],
    queryFn: () => sharingService.listDocumentShares(documentId),
    enabled: Boolean(documentId),
  });

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<GrantFormValues>({
    resolver: zodResolver(grantSchema),
    defaultValues: { email: '', permission: 'view' },
  });

  const emailValue = watch('email');

  const handleLookupRecipient = async () => {
    const trimmed = emailValue.trim().toLowerCase();
    if (!trimmed) return;
    setIsLookingUp(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      const user = await authService.getUserByEmail(trimmed);
      setLookupResult(user);
    } catch (err) {
      setLookupError(
        err instanceof ApiError && err.status === 404
          ? 'No registered TrustVault account found with that email.'
          : err instanceof ApiError
          ? err.message
          : 'Unable to look up recipient.'
      );
    } finally {
      setIsLookingUp(false);
    }
  };

  const grantMutation = useMutation({
    mutationFn: (values: GrantFormValues) =>
      sharingService.grantAccess(documentId, {
        email: values.email.trim().toLowerCase(),
        permission: values.permission,
      }),
    onSuccess: (created) => {
      showToast({
        variant: 'success',
        title: 'Access granted',
        description: `${created.recipientEmail} now has ${created.permission.toUpperCase()} permission.`,
      });
      reset({ email: '', permission: 'view' });
      setLookupResult(null);
      void queryClient.invalidateQueries({ queryKey: ['document-shares', documentId] });
      void queryClient.invalidateQueries({ queryKey: ['document-detail', documentId] });
      void queryClient.invalidateQueries({ queryKey: ['permissions'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Failed to grant access',
        description: err instanceof ApiError ? err.message : 'Unable to update sharing permissions.',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ email, permission }: { email: string; permission: PermissionType }) =>
      sharingService.updatePermission(documentId, email, { permission }),
    onSuccess: (updated) => {
      showToast({
        variant: 'success',
        title: 'Permission updated',
        description: `${updated.recipientEmail} updated to ${updated.permission.toUpperCase()}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['document-shares', documentId] });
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
    mutationFn: (email: string) => sharingService.revokeAccess(documentId, email),
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: 'Access revoked',
        description: `Access removed for ${revokeTarget?.recipientEmail}.`,
      });
      setRevokeTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['document-shares', documentId] });
      void queryClient.invalidateQueries({ queryKey: ['document-detail', documentId] });
      void queryClient.invalidateQueries({ queryKey: ['permissions'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Revocation failed',
        description: err instanceof ApiError ? err.message : 'Unable to revoke access.',
      });
    },
  });

  return (
    <DashboardLayout
      title="Manage Access"
      breadcrumbs={[
        { label: 'My Documents', to: '/documents' },
        { label: doc?.name || 'Document', to: `/documents/${documentId}` },
        { label: 'Manage Access' },
      ]}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link to={`/documents/${documentId}`}>
            <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to Document
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Grant Access Form */}
          <div className="lg:col-span-2 rounded-xl border border-vault-border bg-vault-card p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <UserPlus className="h-5 w-5 text-vault-primary" />
              <h2 className="text-base font-semibold text-vault-text">Grant Access</h2>
            </div>

            <form
              onSubmit={handleSubmit((values) => grantMutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-2">
                <Input
                  label="Recipient Email"
                  type="email"
                  placeholder="colleague@company.com"
                  leftIcon={<Mail className="h-4 w-4" />}
                  error={errors.email?.message}
                  {...register('email')}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleLookupRecipient()}
                  isLoading={isLookingUp}
                  leftIcon={<Search className="h-3.5 w-3.5" />}
                >
                  Verify Recipient Email
                </Button>
                {lookupResult && (
                  <div className="flex items-center gap-2 rounded-lg border border-vault-success/40 bg-vault-success/10 px-3 py-2 text-xs text-vault-success">
                    <UserCheck className="h-4 w-4 shrink-0" />
                    <span>
                      Verified: <strong>{lookupResult.fullName}</strong> ({lookupResult.email})
                    </span>
                  </div>
                )}
                {lookupError && (
                  <p className="text-xs text-vault-danger">{lookupError}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="permission-select"
                  className="block text-sm font-medium text-vault-text"
                >
                  Permission Level
                </label>
                <select
                  id="permission-select"
                  className="w-full rounded-lg border border-vault-border bg-vault-bg px-3 py-2 text-sm text-vault-text focus:outline-none focus:ring-2 focus:ring-vault-primary/60"
                  {...register('permission')}
                >
                  <option value="view">VIEW — Protected preview only</option>
                  <option value="download">DOWNLOAD — Preview + PDF download</option>
                </select>
              </div>

              <Button
                type="submit"
                className="w-full"
                isLoading={grantMutation.isPending}
                leftIcon={<KeyRound className="h-4 w-4" />}
              >
                Grant Access
              </Button>
            </form>
          </div>

          {/* Active Shared Users */}
          <div className="lg:col-span-3 rounded-xl border border-vault-border bg-vault-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-vault-text">Active Shared Users</h2>
                <p className="text-xs text-vault-muted">
                  Update permission tiers or revoke access immediately.
                </p>
              </div>
              {shares && <Badge variant="primary">{shares.length} users</Badge>}
            </div>

            {docLoading || sharesLoading ? (
              <Loading label="Loading access list..." />
            ) : isError ? (
              <ErrorState
                message={error instanceof ApiError ? error.message : 'Unable to load access list.'}
                onRetry={() => void refetch()}
              />
            ) : !shares || shares.length === 0 ? (
              <EmptyState
                icon={<KeyRound className="h-6 w-6" />}
                title="Private document"
                description="No recipients have been granted access to this document yet."
              />
            ) : (
              <ul className="divide-y divide-vault-border">
                {shares.map((share) => (
                  <li
                    key={share.recipientEmail}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-vault-text truncate">
                          {share.recipientEmail}
                        </span>
                        <Badge variant={share.status === 'active' ? 'success' : 'danger'}>
                          {share.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-vault-muted mt-0.5">
                        Shared {formatDateTime(share.sharedAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Permission for ${share.recipientEmail}`}
                        value={share.permission}
                        onChange={(e) =>
                          updateMutation.mutate({
                            email: share.recipientEmail,
                            permission: e.target.value as PermissionType,
                          })
                        }
                        disabled={updateMutation.isPending}
                        className="rounded-lg border border-vault-border bg-vault-bg px-2.5 py-1.5 text-xs font-medium text-vault-text focus:outline-none focus:ring-2 focus:ring-vault-primary/60"
                      >
                        <option value="view">VIEW</option>
                        <option value="download">DOWNLOAD</option>
                      </select>

                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setRevokeTarget(share)}
                        leftIcon={<ShieldOff className="h-3.5 w-3.5" />}
                      >
                        Revoke
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => revokeTarget && revokeMutation.mutate(revokeTarget.recipientEmail)}
        title="Revoke access"
        message={`Revoke all access for ${revokeTarget?.recipientEmail}? They will immediately lose permission to preview or download this document.`}
        confirmLabel="Revoke access"
        isLoading={revokeMutation.isPending}
      />
    </DashboardLayout>
  );
};
