import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '@/App';
import { authService } from '@/services/authService';
import { documentService } from '@/services/documentService';
import { sharingService } from '@/services/sharingService';
import { renderWithProviders } from './testUtils';

const mockUser = {
  id: 1,
  fullName: 'Alice Smith',
  email: 'alice@example.com',
  role: 'user' as const,
  status: 'active' as const,
  createdAt: '2026-01-01T00:00:00Z',
};

describe('Sharing & Permission Management', () => {
  it('displays active shares, updates permission, and revokes access with confirmation', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({ user: mockUser });
    vi.spyOn(documentService, 'getDocumentDetail').mockResolvedValue({
      id: 'doc-1',
      name: 'Contract.pdf',
      ownerId: 1,
      ownerEmail: 'alice@example.com',
      mimeType: 'application/pdf',
      sizeBytes: 51200,
      pageCount: 2,
      uploadedAt: '2026-12-01T10:00:00Z',
      sharedCount: 1,
      isShared: true,
      shares: [],
      recentAudit: [],
    });
    vi.spyOn(sharingService, 'listDocumentShares').mockResolvedValue([
      {
        documentId: 'doc-1',
        recipientId: 2,
        recipientEmail: 'bob@example.com',
        permission: 'view',
        status: 'active',
        sharedAt: '2026-12-02T10:00:00Z',
      },
    ]);
    const updateSpy = vi.spyOn(sharingService, 'updatePermission').mockResolvedValue({
      documentId: 'doc-1',
      recipientId: 2,
      recipientEmail: 'bob@example.com',
      permission: 'download',
      status: 'active',
      sharedAt: '2026-12-02T10:00:00Z',
    });
    const revokeSpy = vi.spyOn(sharingService, 'revokeAccess').mockResolvedValue(undefined);

    renderWithProviders(<AppRoutes />, { initialEntries: ['/documents/doc-1/access'] });

    expect(await screen.findByText('bob@example.com')).toBeInTheDocument();

    const permSelect = screen.getByLabelText('Permission for bob@example.com');
    await userEvent.selectOptions(permSelect, 'download');
    await waitFor(() =>
      expect(updateSpy).toHaveBeenCalledWith('doc-1', 'bob@example.com', { permission: 'download' })
    );

    await userEvent.click(screen.getByRole('button', { name: /revoke/i }));
    expect(await screen.findByText(/revoke all access for bob@example\.com/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /revoke access/i }));
    await waitFor(() => expect(revokeSpy).toHaveBeenCalledWith('doc-1', 'bob@example.com'));
  });
});
