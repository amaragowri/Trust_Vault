import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, Eye, FileText, Info, Users } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { Modal } from '@/components/common/Modal';
import { documentService } from '@/services/documentService';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import type { DocumentItem } from '@/types';
import { formatBytes, formatDateTime } from '@/utils/format';

export const SharedWithMePage: React.FC = () => {
  const { showToast } = useToast();
  const [selectedPermissionInfo, setSelectedPermissionInfo] = useState<DocumentItem | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['shared-with-me'],
    queryFn: () => documentService.listSharedWithMe(),
  });

  const handleDownload = async (doc: DocumentItem) => {
    try {
      await documentService.downloadDocument(doc.id, doc.name);
      showToast({ variant: 'success', title: 'Download started' });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Download failed',
        description: err instanceof Error ? err.message : 'Unable to download document.',
      });
    }
  };

  const columns: Column<DocumentItem>[] = [
    {
      key: 'name',
      header: 'Document',
      render: (doc) => (
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-vault-secondary/15 text-vault-secondary">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <Link
              to={`/documents/${doc.id}/view`}
              className="font-medium text-vault-text hover:text-vault-primary truncate block"
            >
              {doc.name}
            </Link>
            <span className="text-xs text-vault-muted">{formatBytes(doc.sizeBytes)}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'owner',
      header: 'Owner',
      render: (doc) => <span className="text-vault-muted">{doc.ownerEmail}</span>,
    },
    {
      key: 'permission',
      header: 'Permission',
      render: (doc) => (
        <Badge variant={doc.permission === 'download' ? 'secondary' : 'primary'}>
          {(doc.permission || 'view').toUpperCase()}
        </Badge>
      ),
    },
    {
      key: 'sharedAt',
      header: 'Shared Date',
      render: (doc) => (
        <span className="text-vault-muted">{formatDateTime(doc.sharedAt || doc.uploadedAt)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Access Status',
      render: (doc) => (
        <Badge variant={doc.accessStatus === 'revoked' ? 'danger' : 'success'}>
          {doc.accessStatus === 'revoked' ? 'Revoked' : 'Active'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (doc) => (
        <div className="flex items-center gap-1.5">
          <Link to={`/documents/${doc.id}/view`}>
            <Button variant="outline" size="sm" leftIcon={<Eye className="h-3.5 w-3.5" />}>
              View
            </Button>
          </Link>
          {doc.permission === 'download' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleDownload(doc)}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              Download
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            aria-label={`View permission details for ${doc.name}`}
            onClick={() => setSelectedPermissionInfo(doc)}
          >
            <Info className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout title="Shared With Me" breadcrumbs={[{ label: 'Shared With Me' }]}>
      {isLoading ? (
        <Loading label="Loading shared documents..." />
      ) : isError ? (
        <ErrorState
          message={error instanceof ApiError ? error.message : 'Unable to load shared documents.'}
          onRetry={() => void refetch()}
        />
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No shared documents"
          description="Documents shared with your account will appear here."
        />
      ) : (
        <DataTable columns={columns} data={data} keyExtractor={(doc) => doc.id} />
      )}

      <Modal
        isOpen={Boolean(selectedPermissionInfo)}
        onClose={() => setSelectedPermissionInfo(null)}
        title="Permission Information"
        maxWidthClass="max-w-md"
      >
        {selectedPermissionInfo && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-vault-border pb-2">
              <span className="text-vault-muted">Document</span>
              <span className="font-medium text-vault-text">{selectedPermissionInfo.name}</span>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <span className="text-vault-muted">Owner</span>
              <span className="text-vault-text">{selectedPermissionInfo.ownerEmail}</span>
            </div>
            <div className="flex justify-between border-b border-vault-border pb-2">
              <span className="text-vault-muted">Granted Level</span>
              <Badge variant={selectedPermissionInfo.permission === 'download' ? 'secondary' : 'primary'}>
                {(selectedPermissionInfo.permission || 'view').toUpperCase()}
              </Badge>
            </div>
            <p className="text-xs text-vault-muted pt-1">
              {selectedPermissionInfo.permission === 'download'
                ? 'You are authorized to preview pages and download the original PDF file.'
                : 'You are authorized for read-only page preview. Downloading the original file is disabled.'}
            </p>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};
