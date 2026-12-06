import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { AppRoutes } from '@/App';
import { authService } from '@/services/authService';
import { documentService } from '@/services/documentService';
import { ApiError } from '@/services/api';
import { renderWithProviders } from './testUtils';

const mockUser = {
  id: 1,
  fullName: 'Alice Smith',
  email: 'alice@example.com',
  role: 'user' as const,
  status: 'active' as const,
  createdAt: '2026-01-01T00:00:00Z',
};

describe('Document Management & Viewer', () => {
  it('renders document list and handles API error states gracefully', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({ user: mockUser });
    vi.spyOn(documentService, 'listOwnedDocuments').mockResolvedValue({
      documents: [
        {
          id: 'doc-1',
          name: 'Q4-Security-Audit.pdf',
          ownerId: 1,
          ownerEmail: 'alice@example.com',
          mimeType: 'application/pdf',
          sizeBytes: 204800,
          pageCount: 8,
          uploadedAt: '2026-12-01T10:00:00Z',
          sharedCount: 2,
          isShared: true,
        },
      ],
      total: 1,
    });

    renderWithProviders(<AppRoutes />, { initialEntries: ['/documents'] });

    expect(await screen.findByText('Q4-Security-Audit.pdf')).toBeInTheDocument();
    expect(screen.getByText('Shared (2)')).toBeInTheDocument();
  });

  it('validates non-PDF and oversized files on upload page', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({ user: mockUser });
    vi.spyOn(documentService, 'listOwnedDocuments').mockResolvedValue({ documents: [], total: 0 });

    renderWithProviders(<AppRoutes />, { initialEntries: ['/documents/upload'] });

    const input = await screen.findByLabelText(/select pdf file/i);
    const txtFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [txtFile] } });

    expect(await screen.findByText(/only pdf files \(\.pdf\) are accepted/i)).toBeInTheDocument();

    const hugeBytes = new Uint8Array(13 * 1024 * 1024);
    const hugePdf = new File([hugeBytes], 'huge.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [hugePdf] } });

    expect(await screen.findByText(/exceeds the 12 mb maximum limit/i)).toBeInTheDocument();
  });

  it('renders protected PDF preview and hides download when permission is view-only', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({ user: mockUser });
    vi.spyOn(documentService, 'getDocumentDetail').mockResolvedValue({
      id: 'doc-2',
      name: 'Board-Minutes.pdf',
      ownerId: 99, // Different owner
      ownerEmail: 'owner@example.com',
      mimeType: 'application/pdf',
      sizeBytes: 102400,
      pageCount: 3,
      uploadedAt: '2026-12-01T10:00:00Z',
      sharedCount: 1,
      isShared: true,
      permission: 'view',
      shares: [],
      recentAudit: [],
    });

    renderWithProviders(<AppRoutes />, { initialEntries: ['/documents/doc-2/view'] });

    const titles = await screen.findAllByText('Board-Minutes.pdf');
    expect(titles.length).toBeGreaterThan(0);
    expect(screen.getByText('View Only')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /download pdf/i })).not.toBeInTheDocument();
    expect(screen.getByAltText('Board-Minutes.pdf — Page 1')).toHaveAttribute(
      'src',
      '/api/documents/doc-2/preview/0'
    );
  });

  it('displays API error state when unauthorized document is requested', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({ user: mockUser });
    vi.spyOn(documentService, 'getDocumentDetail').mockRejectedValue(
      new ApiError({ status: 404, message: 'Document not found' })
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/documents/missing/view'] });

    expect(await screen.findByText('Document not found')).toBeInTheDocument();
  });
});
