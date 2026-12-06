import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Download,
  Eye,
  FileText,
  KeyRound,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { documentService } from '@/services/documentService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import { formatBytes, formatDateTime } from '@/utils/format';

export const DocumentDetailsPage: React.FC = () => {
  const { documentId = '' } = useParams<{ documentId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data: doc, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['document-detail', documentId],
    queryFn: () => documentService.getDocumentDetail(documentId),
    enabled: Boolean(documentId),
  });

  const deleteMutation = useMutation({
    mutationFn: () => documentService.deleteDocument(documentId),
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: 'Document deleted',
        description: 'The document has been permanently removed.',
      });
      void queryClient.invalidateQueries({ queryKey: ['owned-documents'] });
      navigate('/documents', { replace: true });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Delete failed',
        description: err instanceof ApiError ? err.message : 'Unable to delete document.',
      });
    },
  });

  const handleDownload = async () => {
    if (!doc) return;
    try {
      await documentService.downloadDocument(doc.id, doc.name);
      showToast({ variant: 'success', title: 'Download started' });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Download failed',
        description: err instanceof Error ? err.message : 'Unable to download file.',
      });
    }
  };

  const isOwner = doc && user && String(doc.ownerId) === String(user.id);
  const canDownload = Boolean(isOwner || doc?.permission === 'download');

  return (
    <DashboardLayout
      title="Document Details"
      breadcrumbs={[
        { label: 'My Documents', to: '/documents' },
        { label: doc?.name || 'Details' },
      ]}
    >
      {isLoading ? (
        <Loading label="Loading document metadata..." />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : 'Document could not be loaded.'}
          onRetry={() => void refetch()}
        />
      ) : doc ? (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Link to="/documents">
                <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back
                </Button>
              </Link>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-vault-primary/15 text-vault-primary">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-vault-text truncate">{doc.name}</h2>
                <p className="text-xs text-vault-muted">Owner: {doc.ownerEmail}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link to={`/documents/${doc.id}/view`}>
                <Button leftIcon={<Eye className="h-4 w-4" />}>View Document</Button>
              </Link>
              {canDownload && (
                <Button
                  variant="outline"
                  onClick={() => void handleDownload()}
                  leftIcon={<Download className="h-4 w-4" />}
                >
                  Download
                </Button>
              )}
              {isOwner && (
                <>
                  <Link to={`/documents/${doc.id}/access`}>
                    <Button variant="secondary" leftIcon={<KeyRound className="h-4 w-4" />}>
                      Manage Access
                    </Button>
                  </Link>
                  <Button
                    variant="danger"
                    onClick={() => setConfirmDelete(true)}
                    leftIcon={<Trash2 className="h-4 w-4" />}
                  >
                    Delete
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Metadata */}
            <div className="rounded-xl border border-vault-border bg-vault-card p-6 space-y-4">
              <h3 className="text-base font-semibold text-vault-text">Metadata</h3>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-2 border-b border-vault-border pb-2">
                  <dt className="text-vault-muted">File Type</dt>
                  <dd className="font-medium text-vault-text">{doc.mimeType || 'application/pdf'}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-vault-border pb-2">
                  <dt className="text-vault-muted">File Size</dt>
                  <dd className="font-medium text-vault-text">{formatBytes(doc.sizeBytes)}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-vault-border pb-2">
                  <dt className="text-vault-muted">Pages</dt>
                  <dd className="font-medium text-vault-text">{doc.pageCount}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-vault-border pb-2">
                  <dt className="text-vault-muted">Upload Date</dt>
                  <dd className="font-medium text-vault-text">{formatDateTime(doc.uploadedAt)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-vault-muted">Sharing Status</dt>
                  <dd>
                    <Badge variant={doc.isShared ? 'primary' : 'default'}>
                      {doc.isShared ? `Shared (${doc.sharedCount})` : 'Private'}
                    </Badge>
                  </dd>
                </div>
              </dl>
            </div>

            {/* Shared Users */}
            <div className="rounded-xl border border-vault-border bg-vault-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-vault-text">Shared Users</h3>
                {isOwner && (
                  <Link
                    to={`/documents/${doc.id}/access`}
                    className="text-xs font-medium text-vault-primary hover:underline"
                  >
                    Edit access
                  </Link>
                )}
              </div>
              {doc.shares.length === 0 ? (
                <p className="text-sm text-vault-muted">
                  This document is private and not shared with any recipients.
                </p>
              ) : (
                <ul className="divide-y divide-vault-border">
                  {doc.shares.map((share) => (
                    <li key={share.recipientEmail} className="py-2.5 flex items-center justify-between gap-2">
                      <span className="text-sm text-vault-text truncate">{share.recipientEmail}</span>
                      <Badge variant={share.permission === 'download' ? 'secondary' : 'primary'}>
                        {share.permission.toUpperCase()}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recent Activity */}
            <div className="rounded-xl border border-vault-border bg-vault-card p-6 space-y-4">
              <h3 className="text-base font-semibold text-vault-text">Recent Activity</h3>
              {doc.recentAudit.length === 0 ? (
                <p className="text-sm text-vault-muted">No recorded events for this document.</p>
              ) : (
                <ul className="divide-y divide-vault-border">
                  {doc.recentAudit.slice(0, 6).map((entry) => (
                    <li key={entry.seq} className="py-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-vault-text capitalize">
                          {entry.action}
                        </span>
                        <span className="text-[11px] text-vault-muted">
                          {formatDateTime(entry.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs text-vault-muted truncate">{entry.actorEmail}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => deleteMutation.mutate()}
        title="Delete document"
        message={`Permanently delete "${doc?.name}"? This action cannot be undone and revokes all shared access.`}
        confirmLabel="Delete document"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
