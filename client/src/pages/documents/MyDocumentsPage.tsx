import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Eye,
  FileText,
  Grid,
  KeyRound,
  List,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SearchBar } from '@/components/common/SearchBar';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Pagination } from '@/components/common/Pagination';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { documentService } from '@/services/documentService';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import type { DocumentItem } from '@/types';
import { formatBytes, formatDateTime } from '@/utils/format';

export const MyDocumentsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [sortBy, setSortBy] = useState<'uploadedAt' | 'name' | 'sizeBytes'>('uploadedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);
  const pageSize = 10;

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['owned-documents', { search, sortBy, sortOrder, page, pageSize }],
    queryFn: () =>
      documentService.listOwnedDocuments({
        search: search || undefined,
        sortBy,
        sortOrder,
        page,
        limit: pageSize,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (documentId: string) => documentService.deleteDocument(documentId),
    onSuccess: () => {
      showToast({
        variant: 'success',
        title: 'Document deleted',
        description: 'The document and all active shares have been removed.',
      });
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['owned-documents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Delete failed',
        description: err instanceof ApiError ? err.message : 'Unable to delete document.',
      });
    },
  });

  const columns: Column<DocumentItem>[] = [
    {
      key: 'name',
      header: 'Document',
      render: (doc) => (
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-vault-primary/15 text-vault-primary">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <Link
              to={`/documents/${doc.id}`}
              className="font-medium text-vault-text hover:text-vault-primary truncate block"
            >
              {doc.name}
            </Link>
            <span className="text-xs text-vault-muted">PDF · {doc.pageCount} pages</span>
          </div>
        </div>
      ),
    },
    {
      key: 'size',
      header: 'Size',
      render: (doc) => <span className="text-vault-muted">{formatBytes(doc.sizeBytes)}</span>,
    },
    {
      key: 'uploadedAt',
      header: 'Uploaded',
      render: (doc) => <span className="text-vault-muted">{formatDateTime(doc.uploadedAt)}</span>,
    },
    {
      key: 'status',
      header: 'Sharing Status',
      render: (doc) => (
        <Badge variant={doc.isShared ? 'primary' : 'default'}>
          {doc.isShared ? `Shared (${doc.sharedCount})` : 'Private'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (doc) => (
        <div className="flex items-center gap-1.5">
          <Link to={`/documents/${doc.id}/view`} title="Preview PDF">
            <Button variant="ghost" size="sm" aria-label={`View ${doc.name}`}>
              <Eye className="h-4 w-4" />
            </Button>
          </Link>
          <Link to={`/documents/${doc.id}/access`} title="Manage access">
            <Button variant="ghost" size="sm" aria-label={`Share ${doc.name}`}>
              <Share2 className="h-4 w-4" />
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(doc)}
            aria-label={`Delete ${doc.name}`}
            className="text-vault-danger hover:text-vault-danger hover:bg-vault-danger/10"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="My Documents"
      breadcrumbs={[{ label: 'My Documents' }]}
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search your documents..."
            className="w-full sm:max-w-sm"
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Sort documents"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split(':') as [
                  'uploadedAt' | 'name' | 'sizeBytes',
                  'asc' | 'desc'
                ];
                setSortBy(field);
                setSortOrder(order);
                setPage(1);
              }}
              className="rounded-lg border border-vault-border bg-vault-card px-3 py-2 text-sm text-vault-text focus:outline-none focus:ring-2 focus:ring-vault-primary/60"
            >
              <option value="uploadedAt:desc">Newest first</option>
              <option value="uploadedAt:asc">Oldest first</option>
              <option value="name:asc">Name (A–Z)</option>
              <option value="name:desc">Name (Z–A)</option>
              <option value="sizeBytes:desc">Largest first</option>
            </select>

            <div className="flex rounded-lg border border-vault-border bg-vault-card p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`rounded-md p-1.5 ${
                  viewMode === 'list' ? 'bg-vault-primary text-white' : 'text-vault-muted hover:text-vault-text'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`rounded-md p-1.5 ${
                  viewMode === 'grid' ? 'bg-vault-primary text-white' : 'text-vault-muted hover:text-vault-text'
                }`}
              >
                <Grid className="h-4 w-4" />
              </button>
            </div>

            <Link to="/documents/upload">
              <Button leftIcon={<Plus className="h-4 w-4" />}>Upload PDF</Button>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <Loading label="Loading your documents..." />
        ) : isError ? (
          <ErrorState
            message={error instanceof ApiError ? error.message : 'Unable to load documents.'}
            onRetry={() => void refetch()}
          />
        ) : !data || data.documents.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title={search ? 'No matching documents' : 'No documents yet'}
            description={
              search
                ? 'Try adjusting your search filter.'
                : 'Upload your first private PDF document to get started.'
            }
            action={
              !search ? (
                <Link to="/documents/upload">
                  <Button leftIcon={<Plus className="h-4 w-4" />}>Upload Document</Button>
                </Link>
              ) : undefined
            }
          />
        ) : viewMode === 'list' ? (
          <>
            <DataTable
              columns={columns}
              data={data.documents}
              keyExtractor={(doc) => doc.id}
            />
            <Pagination
              currentPage={page}
              totalItems={data.total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-vault-border bg-vault-card p-5 flex flex-col justify-between gap-4 hover:bg-vault-card-hover transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-vault-primary/15 text-vault-primary">
                        <FileText className="h-5 w-5" />
                      </div>
                      <Badge variant={doc.isShared ? 'primary' : 'default'}>
                        {doc.isShared ? `Shared (${doc.sharedCount})` : 'Private'}
                      </Badge>
                    </div>
                    <div>
                      <Link
                        to={`/documents/${doc.id}`}
                        className="font-semibold text-vault-text hover:text-vault-primary line-clamp-1"
                      >
                        {doc.name}
                      </Link>
                      <p className="mt-1 text-xs text-vault-muted">
                        {formatBytes(doc.sizeBytes)} · {doc.pageCount} pages
                      </p>
                      <p className="mt-0.5 text-xs text-vault-muted">
                        Uploaded {formatDateTime(doc.uploadedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-vault-border pt-3">
                    <div className="flex items-center gap-2">
                      <Link to={`/documents/${doc.id}/view`}>
                        <Button variant="outline" size="sm" leftIcon={<Eye className="h-3.5 w-3.5" />}>
                          View
                        </Button>
                      </Link>
                      <Link to={`/documents/${doc.id}/access`}>
                        <Button variant="ghost" size="sm" leftIcon={<KeyRound className="h-3.5 w-3.5" />}>
                          Access
                        </Button>
                      </Link>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(doc)}
                      aria-label={`Delete ${doc.name}`}
                      className="text-vault-danger hover:bg-vault-danger/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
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
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete document"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"? All active shares will be revoked immediately.`}
        confirmLabel="Delete document"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
