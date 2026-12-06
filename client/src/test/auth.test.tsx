import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '@/App';
import { authService } from '@/services/authService';
import { ApiError } from '@/services/api';
import { renderWithProviders } from './testUtils';

describe('Authentication Flows', () => {
  it('validates login form inputs and shows error on invalid credentials', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockRejectedValue(
      new ApiError({ status: 401, message: 'Unauthorized' })
    );
    const loginSpy = vi.spyOn(authService, 'login').mockRejectedValue(
      new ApiError({ status: 401, message: 'Invalid email or password.' })
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    const submitBtn = await screen.findByRole('button', { name: /sign in/i });
    await userEvent.click(submitBtn);

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/password must be at least 12 characters/i)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await userEvent.type(screen.getByLabelText(/^password$/i), 'WrongPassword123!');
    await userEvent.click(submitBtn);

    await waitFor(() => expect(loginSpy).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
  });

  it('validates registration form including password match and duplicate email (409)', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockRejectedValue(
      new ApiError({ status: 401, message: 'Unauthorized' })
    );
    const registerSpy = vi.spyOn(authService, 'register').mockRejectedValue(
      new ApiError({ status: 409, message: 'Email already exists' })
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/register'] });

    await userEvent.type(await screen.findByLabelText(/full name/i), 'Alice Smith');
    await userEvent.type(screen.getByLabelText(/email address/i), 'alice@example.com');
    await userEvent.type(screen.getByLabelText(/^password$/i), 'StrongPass12345!');
    await userEvent.type(screen.getByLabelText(/^confirm password$/i), 'DifferentPass123!');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText(/^confirm password$/i));
    await userEvent.type(screen.getByLabelText(/^confirm password$/i), 'StrongPass12345!');
    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => expect(registerSpy).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText(/an account with this email address already exists/i)
    ).toBeInTheDocument();
  });

  it('logs out an authenticated user and redirects to login', async () => {
    vi.spyOn(authService, 'getCurrentSession').mockResolvedValue({
      user: {
        id: 1,
        fullName: 'Alice Smith',
        email: 'alice@example.com',
        role: 'user',
        status: 'active',
        createdAt: '2026-01-01T00:00:00Z',
      },
    });
    const logoutSpy = vi.spyOn(authService, 'logout').mockResolvedValue(undefined);

    renderWithProviders(<AppRoutes />, { initialEntries: ['/profile'] });

    const logoutBtn = await screen.findByRole('button', { name: /logout/i });
    await userEvent.click(logoutBtn);

    await waitFor(() => expect(logoutSpy).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/sign in to your vault/i)).toBeInTheDocument();
  });
});
