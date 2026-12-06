import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileText, Lock, UploadCloud, X } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { documentService } from '@/services/documentService';
import { useToast } from '@/context/ToastContext';
import { formatBytes, formatDateTime } from '@/utils/format';

const MAX_FILE_SIZE_BYTES = 12 * 1024 * 1024; // 12 MB backend limit

export const DocumentUploadPage: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccessDocId, setUploadSuccessDocId] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: recentDocs } = useQuery({
    queryKey: ['owned-documents', { page: 1, limit: 5, sortBy: 'uploadedAt', sortOrder: 'desc' }],
    queryFn: () =>
      documentService.listOwnedDocuments({
        page: 1,
        limit: 5,
        sortBy: 'uploadedAt',
        sortOrder: 'desc',
      }),
  });

  const validateAndSelectFile = (file: File | null) => {
    setValidationError(null);
    setUploadSuccessDocId(null);
    setUploadProgress(0);
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const isPdfMime = file.type === 'application/pdf';
    const hasPdfExt = file.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !hasPdfExt) {
      setValidationError('Only PDF files (.pdf) are accepted.');
      setSelectedFile(null);
      return;
    }
    if (file.size === 0) {
      setValidationError('The selected PDF file is empty.');
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setValidationError(
        `File size (${formatBytes(file.size)}) exceeds the 12 MB maximum limit.`
      );
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    validateAndSelectFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || isUploading) return;
    setIsUploading(true);
    setUploadProgress(0);
    setValidationError(null);

    try {
      const created = await documentService.uploadDocument(selectedFile, (percent) => {
        setUploadProgress(percent);
      });
      setUploadSuccessDocId(created.id);
      setSelectedFile(null);
      showToast({
        variant: 'success',
        title: 'Document uploaded',
        description: `${created.name} is stored privately in your vault.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['owned-documents'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Document upload failed.';
      setValidationError(msg);
      showToast({
        variant: 'error',
        title: 'Upload failed',
        description: msg,
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <DashboardLayout
      title="Upload Document"
      breadcrumbs={[{ label: 'My Documents', to: '/documents' }, { label: 'Upload' }]}
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-vault-border bg-vault-card p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-vault-text">Upload a Private PDF</h2>
                <p className="mt-1 text-sm text-vault-muted">
                  Accepted: PDF only · Max 12 MB · 1 to 100 pages · Non-password-protected.
                </p>
              </div>
              <Badge variant="default">
                <Lock className="h-3 w-3" /> Private by default
              </Badge>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
                isDragging
                  ? 'border-vault-primary bg-vault-primary/10'
                  : 'border-vault-border bg-vault-bg/50 hover:border-vault-primary/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                aria-label="Select PDF file"
                onChange={(e) => validateAndSelectFile(e.target.files?.[0] ?? null)}
              />
              <UploadCloud className="mx-auto h-10 w-10 text-vault-primary" />
              <p className="mt-3 text-sm font-medium text-vault-text">
                Drag and drop your PDF here, or click to browse
              </p>
              <p className="mt-1 text-xs text-vault-muted">
                PDF files up to 12 MB and 100 pages
              </p>
            </div>

            {validationError && (
              <div
                role="alert"
                className="rounded-lg border border-vault-danger/40 bg-vault-danger/10 px-4 py-3 text-sm text-vault-danger"
              >
                {validationError}
              </div>
            )}

            {selectedFile && (
              <div className="rounded-lg border border-vault-border bg-vault-bg/60 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-5 w-5 text-vault-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-vault-text truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-vault-muted">{formatBytes(selectedFile.size)}</p>
                    </div>
                  </div>
                  {!isUploading && (
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      aria-label="Remove selected file"
                      className="text-vault-muted hover:text-vault-text p-1"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {isUploading && (
                  <div className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-vault-border">
                      <div
                        className="h-full bg-vault-primary transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-xs text-vault-muted text-right">{uploadProgress}%</p>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button onClick={() => void handleUpload()} isLoading={isUploading}>
                    {isUploading ? 'Uploading...' : 'Upload to Vault'}
                  </Button>
                </div>
              </div>
            )}

            {uploadSuccessDocId && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-lg border border-vault-success/40 bg-vault-success/10 p-4">
                <div className="flex items-center gap-2.5 text-sm text-vault-success font-medium">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>Upload complete. Document is private by default.</span>
                </div>
                <Link to={`/documents/${uploadSuccessDocId}`}>
                  <Button size="sm" variant="outline">
                    View Document Details
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Upload History */}
        <div className="rounded-xl border border-vault-border bg-vault-card p-6">
          <h2 className="text-base font-semibold text-vault-text">Recent Uploads</h2>
          <p className="mt-1 text-xs text-vault-muted">Latest documents stored in your vault</p>
          {!recentDocs || recentDocs.documents.length === 0 ? (
            <p className="mt-6 text-sm text-vault-muted">No uploads yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-vault-border">
              {recentDocs.documents.map((doc) => (
                <li key={doc.id} className="py-3">
                  <Link
                    to={`/documents/${doc.id}`}
                    className="text-sm font-medium text-vault-text hover:text-vault-primary truncate block"
                  >
                    {doc.name}
                  </Link>
                  <p className="text-xs text-vault-muted mt-0.5">
                    {formatBytes(doc.sizeBytes)} · {formatDateTime(doc.uploadedAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
