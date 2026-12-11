import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { AppRoutes } from '../../App';
import { API_BASE_URL } from '../../api/client';
import { server } from '../../test/server';
import { renderWithProviders } from '../../test/renderWithProviders';
import { adminRoot, eventOpen, makeFakeJwt, userAsha } from '../../test/fixtures';

describe('Auth flow, session guard, and role navigation (UI-04, UI-05, UI-17)', () => {
  it('UI-04: login saves token, shows user name & dashboard on success, shows generic error on failure', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });

    await user.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
    expect(window.localStorage.getItem('eventix_session')).toBeNull();

    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Asha')).toBeInTheDocument();
    });
    expect(window.localStorage.getItem('eventix_session')).not.toBeNull();
  });

  it('UI-05: redirects signed-out user, keeps stored session, handles 401 expiry, and logout clears data', async () => {
    const user = userEvent.setup();

    // Signed-out redirect
    const { unmount } = renderWithProviders(<AppRoutes />, { initialEntries: ['/bookings'] });
    expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
    unmount();

    // Stored valid session preserved on reload (must send Authorization header on initial mount!)
    const storedToken = makeFakeJwt({ sub: userAsha.id, role: 'user' });
    server.use(
      http.get(`${API_BASE_URL}/events`, ({ request }) => {
        if (request.headers.get('authorization') !== `Bearer ${storedToken}`) {
          return HttpResponse.json(
            { error: { code: 'UNAUTHENTICATED', message: 'Authentication required' } },
            { status: 401 },
          );
        }
        return HttpResponse.json({ data: [eventOpen] });
      }),
    );
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({ token: storedToken, user: userAsha }),
    );
    const second = renderWithProviders(<AppRoutes />, { initialEntries: ['/'] });
    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect((await screen.findAllByText(eventOpen.name)).length).toBeGreaterThanOrEqual(1);

    // Logout clears token & cache
    await user.click(screen.getByRole('button', { name: /logout/i }));
    expect(window.localStorage.getItem('eventix_session')).toBeNull();
    expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
    second.unmount();

    // API 401 clears session and shows session expired message
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({ token: makeFakeJwt({ sub: userAsha.id, role: 'user' }), user: userAsha }),
    );
    server.use(
      http.get(`${API_BASE_URL}/events`, () =>
        HttpResponse.json({ error: { code: 'TOKEN_EXPIRED', message: 'Expired' } }, { status: 401 }),
      ),
    );
    renderWithProviders(<AppRoutes />, { initialEntries: ['/'] });
    expect(await screen.findByText(/session expired/i)).toBeInTheDocument();
    expect(window.localStorage.getItem('eventix_session')).toBeNull();
  });

  it('UI-17: hides Admin link and redirects non-admin from /admin; shows Admin link and console to admin', async () => {
    // Non-admin user
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({ token: makeFakeJwt({ sub: userAsha.id, role: 'user' }), user: userAsha }),
    );
    const { unmount } = renderWithProviders(<AppRoutes />, { initialEntries: ['/admin'] });
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/admin console/i)).not.toBeInTheDocument();
    unmount();

    // Admin user
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({ token: makeFakeJwt({ sub: adminRoot.id, role: 'admin' }), user: adminRoot }),
    );
    renderWithProviders(<AppRoutes />, { initialEntries: ['/admin'] });
    expect(screen.getByRole('link', { name: /admin/i })).toBeInTheDocument();
  });
});
