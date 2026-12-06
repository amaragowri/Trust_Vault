import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Shield,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Loading } from '@/components/common/Loading';
import { ErrorState } from '@/components/common/ErrorState';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { documentService } from '@/services/documentService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import { formatBytes } from '@/utils/format';

export const DocumentViewerPage: React.FC = () => {
  const { documentId = '' } = useParams<{ documentId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [currentPage, setCurrentPage] = useState(0);
  const [zoomPercent, setZoomPercent] = useState(100);

  const { data: doc, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['document-detail', documentId],
    queryFn: () => documentService.getDocumentDetail(documentId),
    enabled: Boolean(documentId),
  });

  const isOwner = doc && user && String(doc.ownerId) === String(user.id);
  const canDownload = Boolean(isOwner || doc?.permission === 'download');
  const totalPages = doc?.pageCount || 1;

  const handleDownload = async () => {
    if (!doc) return;
    try {
      await documentService.downloadDocument(doc.id, doc.name);
      showToast({ variant: 'success', title: 'Download started' });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Download failed',
        description: err instanceof Error ? err.message : 'Unable to download PDF.',
      });
    }
  };

  return (
    <DashboardLayout
      title="Secure Document Viewer"
      breadcrumbs={[
        { label: 'Documents', to: '/documents' },
        { label: doc?.name || 'Preview' },
      ]}
    >
      {isLoading ? (
        <Loading label="Loading protected preview..." />
      ) : isError ? (
        <ErrorState
          message={
            error instanceof ApiError
              ? error.message
              : 'You do not have access to view this document.'
          }
          onRetry={() => void refetch()}
        />
      ) : doc ? (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-vault-border bg-vault-card px-4 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(-1)}
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                Back
              </Button>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-vault-text truncate">{doc.name}</p>
                <p className="text-xs text-vault-muted">
                  {formatBytes(doc.sizeBytes)} · {totalPages} pages
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-vault-border bg-vault-bg px-2 py-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setZoomPercent((z) => Math.max(50, z - 25))}
                  disabled={zoomPercent <= 50}
                  aria-label="Zoom out"
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="px-2 text-xs font-medium text-vault-text">{zoomPercent}%</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setZoomPercent((z) => Math.min(200, z + 25))}
                  disabled={zoomPercent >= 200}
                  aria-label="Zoom in"
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-vault-border bg-vault-bg px-2 py-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  disabled={currentPage <= 0}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="px-2 text-xs font-medium text-vault-text">
                  Page {currentPage + 1} of {totalPages}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={currentPage >= totalPages - 1}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              {canDownload ? (
                <Button
                  size="sm"
                  onClick={() => void handleDownload()}
                  leftIcon={<Download className="h-4 w-4" />}
                >
                  Download PDF
                </Button>
              ) : (
                <Badge variant="primary">View Only</Badge>
              )}
            </div>
          </div>

          {/* Security notice */}
          <div className="flex items-center gap-2 rounded-lg border border-vault-border bg-vault-sidebar px-4 py-2.5 text-xs text-vault-muted">
            <Shield className="h-4 w-4 text-vault-primary shrink-0" />
            <span>
              Protected server-rendered preview. Every page delivery is authorized and logged in the
              audit trail.
            </span>
          </div>

          {/* Preview Canvas */}
          <div className="flex justify-center overflow-auto rounded-xl border border-vault-border bg-vault-sidebar p-4 sm:p-8 min-h-[520px]">
            <img
              src={documentService.getPreviewPageUrl(doc.id, currentPage)}
              alt={`${doc.name} — Page ${currentPage + 1}`}
              style={{ width: `${zoomPercent}%`, maxWidth: 'none' }}
              className="rounded-md border border-vault-border bg-white shadow-2xl object-contain"
            />
          </div>
        </div>
      ) : null}
    </DashboardLayout>
  );
};
