import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../App';
import { API_BASE_URL } from '../../api/client';
import { server } from '../../test/server';
import { renderWithProviders } from '../../test/renderWithProviders';

describe('Registration Page (UI-01 to UI-03)', () => {
  it('UI-01: validates name, email, and password client-side without calling API', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.fn();
    server.use(
      http.post(`${API_BASE_URL}/auth/register`, () => {
        registerSpy();
        return HttpResponse.json({}, { status: 201 });
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/register'] });

    await user.type(screen.getByLabelText(/email/i), 'bad-email');
    await user.type(screen.getByLabelText(/password/i), '1234567');
    await user.click(screen.getByRole('button', { name: /register/i }));

    expect(await screen.findByText(/name must be between 1 and 100/i)).toBeInTheDocument();
    expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(registerSpy).not.toHaveBeenCalled();

    // > 72 bytes UTF-8 password
    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), '€'.repeat(25));
    await user.click(screen.getByRole('button', { name: /register/i }));
    expect(await screen.findByText(/at most 72 bytes/i)).toBeInTheDocument();
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it('UI-02: calls register then login and lands on dashboard on success', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ['/register'] });

    await user.type(screen.getByLabelText(/full name/i), 'Asha');
    await user.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /register/i }));

    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect(window.localStorage.getItem('eventix_session')).not.toBeNull();
  });

  it('UI-03: shows 409 EMAIL_TAKEN error on email field while preserving form values', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/auth/register`, () =>
        HttpResponse.json(
          { error: { code: 'EMAIL_TAKEN', message: 'An account with this email already exists' } },
          { status: 409 },
        ),
      ),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/register'] });

    await user.type(screen.getByLabelText(/full name/i), 'Asha');
    await user.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /register/i }));

    expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Asha');
    expect(screen.getByLabelText(/email/i)).toHaveValue('asha@example.com');
  });
});
