import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../App';
import { API_BASE_URL } from '../../api/client';
import {
  adminRoot,
  bookingConfirmed,
  eventOpen,
  eventSoldOut,
  makeFakeJwt,
  userAsha,
} from '../../test/fixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { server } from '../../test/server';

function signInCustomer() {
  window.localStorage.setItem(
    'eventix_session',
    JSON.stringify({ token: makeFakeJwt({ sub: userAsha.id, role: 'user' }), user: userAsha }),
  );
}

function signInAdmin() {
  window.localStorage.setItem(
    'eventix_session',
    JSON.stringify({ token: makeFakeJwt({ sub: adminRoot.id, role: 'admin' }), user: adminRoot }),
  );
}

describe('Explore Page, FAQ, Footer, Notifications, Follows, QR Passes & Auth Enhancements', () => {
  it('renders dedicated /explore sidebar route with HeroCarousel and removes PostgreSQL text from footer', async () => {
    signInCustomer();
    renderWithProviders(<AppRoutes />, { initialEntries: ['/explore'] });

    expect(
      await screen.findByRole('heading', { name: /explore upcoming events/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: /featured event promotions/i }),
    ).toBeInTheDocument();

    const sidebar = screen.getByRole('navigation', { name: /main navigation/i });
    expect(within(sidebar).getByRole('link', { name: /explore events/i })).toHaveAttribute(
      'href',
      '/explore',
    );
    expect(within(sidebar).getByRole('link', { name: /help & support/i })).toHaveAttribute(
      'href',
      '/info/support',
    );
    const navLinks = within(sidebar).getAllByRole('link');
    expect(navLinks[navLinks.length - 1]).toHaveAttribute('href', '/account');
    expect(screen.getByRole('button', { name: /logout/i })).toHaveClass('bg-rose-600');

    const footer = screen.getByRole('contentinfo');
    expect(
      within(footer).queryByText(/protected by transactional postgresql seat reservation/i),
    ).not.toBeInTheDocument();
    expect(within(footer).getByRole('link', { name: /^faq$/i })).toHaveAttribute('href', '/faq');
  });

  it('renders dedicated /faq page with topic filters, search, and accordion expand/collapse', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ['/faq'] });

    expect(
      screen.getByRole('heading', { name: /everything you need to know about eventix/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /tickets & qr passes/i }));
    const qrButton = screen.getByRole('button', { name: /digital qr ticket pass/i });
    await user.click(qrButton);
    expect(qrButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/unique etx ticket code/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/search faqs/i), 'zzzz-nomatch');
    expect(screen.getByText(/no questions match your search/i)).toBeInTheDocument();
  });

  it('toggles event follow state and filters Explore Events by Followed Only', async () => {
    signInCustomer();
    const user = userEvent.setup();
    let followedIds: string[] = [];

    server.use(
      http.get(`${API_BASE_URL}/events`, () =>
        HttpResponse.json({ data: [eventOpen, eventSoldOut] }),
      ),
      http.get(`${API_BASE_URL}/follows`, () =>
        HttpResponse.json({ data: { eventIds: followedIds, organizers: [] } }),
      ),
      http.post(`${API_BASE_URL}/events/${eventOpen.id}/follow`, () => {
        followedIds = [eventOpen.id];
        return HttpResponse.json({ data: { eventIds: followedIds, organizers: [] } });
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/explore'] });

    await user.click(await screen.findByRole('button', { name: `Follow ${eventOpen.name}` }));
    expect(
      await screen.findByRole('button', { name: `Unfollow ${eventOpen.name}` }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /followed only/i }));
    expect(screen.getByText(eventOpen.name)).toBeInTheDocument();
    expect(screen.queryByText(eventSoldOut.name)).not.toBeInTheDocument();
  });

  it('shows notification bell unread count and marks notifications all read', async () => {
    signInCustomer();
    const user = userEvent.setup();
    let unread = 1;

    server.use(
      http.get(`${API_BASE_URL}/notifications`, () =>
        HttpResponse.json({
          data: {
            notifications: [
              {
                id: 'n-1',
                type: 'BOOKING_CONFIRMED',
                title: 'Booking Confirmed',
                message: 'Your 2 tickets for Indie Rock Night are confirmed.',
                eventId: eventOpen.id,
                bookingId: bookingConfirmed.id,
                isRead: unread === 0,
                createdAt: '2026-12-12T10:00:00.000Z',
              },
            ],
            unreadCount: unread,
          },
        }),
      ),
      http.post(`${API_BASE_URL}/notifications/read-all`, () => {
        unread = 0;
        return HttpResponse.json({ data: { updated: 1 } });
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/'] });

    expect(await screen.findByLabelText(/1 unread notifications/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /notifications/i }));
    expect(screen.getByText(/your 2 tickets for indie rock night/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /mark all read/i }));
    await waitFor(() => {
      expect(screen.queryByLabelText(/unread notifications/i)).not.toBeInTheDocument();
    });
  });

  it('opens QR Pass modal and downloads PDF ticket on My Bookings', async () => {
    signInCustomer();
    const user = userEvent.setup();
    const createObjectUrlSpy = vi.fn(() => 'blob:mock-pdf');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(window.URL, 'createObjectURL', {
      value: createObjectUrlSpy,
      configurable: true,
    });
    Object.defineProperty(window.URL, 'revokeObjectURL', {
      value: revokeObjectUrlSpy,
      configurable: true,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    server.use(
      http.get(`${API_BASE_URL}/bookings/me`, () =>
        HttpResponse.json({ data: [bookingConfirmed] }),
      ),
      http.get(`${API_BASE_URL}/bookings/${bookingConfirmed.id}/ticket.pdf`, () =>
        new HttpResponse(new Blob(['%PDF-1.4 mock'], { type: 'application/pdf' }), {
          status: 200,
          headers: { 'Content-Type': 'application/pdf' },
        }),
      ),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/bookings'] });

    await user.click(await screen.findByRole('button', { name: /qr pass/i }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getAllByText(bookingConfirmed.ticketCode!).length).toBeGreaterThanOrEqual(1);
    await user.click(within(dialog).getByRole('button', { name: /^close$/i }));

    await user.click(screen.getByRole('button', { name: /download pdf/i }));
    await waitFor(() => {
      expect(createObjectUrlSpy).toHaveBeenCalled();
    });
    clickSpy.mockRestore();
  });

  it('validates tickets via Admin QR Check-In modal and surfaces conflict errors', async () => {
    signInAdmin();
    const user = userEvent.setup();

    server.use(
      http.post(`${API_BASE_URL}/bookings/validate-ticket`, async ({ request }) => {
        const body = (await request.json()) as { ticketCode: string };
        if (body.ticketCode.includes('USED')) {
          return HttpResponse.json(
            { error: { code: 'ALREADY_CHECKED_IN', message: 'Ticket already checked in' } },
            { status: 409 },
          );
        }
        return HttpResponse.json({
          data: {
            valid: true,
            booking: { ...bookingConfirmed, checkedInAt: '2026-12-12T10:15:00.000Z' },
            attendee: { name: userAsha.name, email: userAsha.email },
          },
        });
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/admin'] });

    await user.click(await screen.findByRole('button', { name: /verify ticket \/ qr/i }));
    const dialog = screen.getByRole('dialog');

    await user.type(within(dialog).getByLabelText(/ticket code or qr payload/i), 'ETX-CONF112233');
    await user.click(within(dialog).getByRole('button', { name: /verify & check in/i }));
    expect(await within(dialog).findByText(/check-in confirmed/i)).toBeInTheDocument();

    const input = within(dialog).getByLabelText(/ticket code or qr payload/i);
    await user.clear(input);
    await user.type(input, 'ETX-USED');
    await user.click(within(dialog).getByRole('button', { name: /verify & check in/i }));
    expect(await within(dialog).findByText(/ticket already checked in/i)).toBeInTheDocument();
  });

  it('supports Forgot Password -> Reset Password flow and honest unconfigured Google Sign-In state', async () => {
    const user = userEvent.setup();

    server.use(
      http.post(`${API_BASE_URL}/auth/forgot-password`, () =>
        HttpResponse.json({
          data: { message: 'If an account matches that email, reset instructions were sent.' },
        }),
      ),
      http.post(`${API_BASE_URL}/auth/reset-password`, () =>
        HttpResponse.json({ data: { message: 'Password updated successfully.' } }),
      ),
    );

    const view = renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });
    const googleBtn = await screen.findByRole('button', { name: /continue with google/i });
    expect(googleBtn).toBeDisabled();

    await user.click(screen.getByRole('link', { name: /forgot password\?/i }));
    expect(await screen.findByRole('heading', { name: /forgot your password/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));
    expect(await screen.findByText(/reset instructions were sent/i)).toBeInTheDocument();

    view.unmount();

    renderWithProviders(<AppRoutes />, {
      initialEntries: ['/reset-password?token=valid-reset-token-12345'],
    });
    await user.type(screen.getByLabelText(/^new password$/i), 'NewSecretPass1!');
    await user.type(screen.getByLabelText(/confirm new password/i), 'NewSecretPass1!');
    await user.click(screen.getByRole('button', { name: /update password/i }));
    expect(await screen.findByText(/your password has been updated/i)).toBeInTheDocument();
  });

  it('shows existing-account alert + Go to Login button on Google signup conflict, while Login signs in normally', async () => {
    const user = userEvent.setup();
    let gisCallback: ((res: { credential?: string }) => void) | null = null;
    const receivedIntents: string[] = [];

    window.google = {
      accounts: {
        id: {
          initialize: ({ callback }) => {
            gisCallback = callback;
          },
          renderButton: (parent) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = 'Google GIS Mock';
            btn.onclick = () => gisCallback?.({ credential: 'mock-google-jwt' });
            parent.appendChild(btn);
          },
        },
      },
    };

    server.use(
      http.get(`${API_BASE_URL}/auth/config`, () =>
        HttpResponse.json({
          data: { googleClientId: 'mock-client-id.apps.googleusercontent.com', emailResetEnabled: false },
        }),
      ),
      http.post(`${API_BASE_URL}/auth/google`, async ({ request }) => {
        const body = (await request.json()) as { credential: string; intent?: string };
        receivedIntents.push(body.intent ?? 'login');
        if (body.intent === 'signup') {
          return HttpResponse.json(
            {
              error: {
                code: 'ACCOUNT_ALREADY_EXISTS',
                message: 'An account with this Google account already exists. Please log in instead.',
              },
            },
            { status: 409 },
          );
        }
        return HttpResponse.json({
          data: {
            token: makeFakeJwt({ sub: userAsha.id, role: 'user' }),
            user: userAsha,
          },
        });
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/register'] });

    await user.click(await screen.findByRole('button', { name: /google gis mock/i }));
    expect(
      await screen.findByText(
        /an account with this google account already exists\. please log in instead\./i,
      ),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('eventix_session')).toBeNull();

    // Clicking Go to Login navigates to /login, where Google Sign-In works normally
    await user.click(screen.getByRole('button', { name: /go to login/i }));
    expect(await screen.findByRole('heading', { name: /sign in to eventix/i })).toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: /google gis mock/i }));
    expect(await screen.findByText(/welcome back, asha!/i)).toBeInTheDocument();
    expect(receivedIntents).toEqual(['signup', 'login']);

    delete window.google;
  });

  it('opens navbar category event dropdown to jump directly to a specific event, and saves optional username on /account', async () => {
    signInCustomer();
    const user = userEvent.setup();

    server.use(
      http.get(`${API_BASE_URL}/events`, () =>
        HttpResponse.json({ data: [eventOpen, eventSoldOut] }),
      ),
      http.patch(`${API_BASE_URL}/auth/profile`, async ({ request }) => {
        const body = (await request.json()) as { username?: string | null };
        return HttpResponse.json({
          data: {
            user: { ...userAsha, username: body.username ?? null, avatarUrl: null },
          },
        });
      }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/account'] });

    // Navbar category dropdown lists events and navigates straight to that specific event
    await user.click(screen.getByRole('button', { name: /concerts/i }));
    await user.click(await screen.findByRole('button', { name: new RegExp(eventOpen.name, 'i') }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    // Navigate back to My Account (read-only by default, no always-visible Upload Photo)
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^close$/i }));
    await user.click(
      within(screen.getByRole('navigation', { name: /main navigation/i })).getByRole('link', {
        name: /my account/i,
      }),
    );

    expect(screen.queryByRole('button', { name: /save changes/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/change profile photo/i)).not.toBeInTheDocument();

    // Click Edit Profile -> Cancel discards unsaved edits
    await user.click(await screen.findByRole('button', { name: /edit profile/i }));
    expect(screen.getByLabelText(/change profile photo/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeDisabled();
    expect(screen.getByLabelText(/email address/i)).toBeDisabled();

    await user.type(screen.getByLabelText(/^username$/i), 'discard_me');
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(screen.queryByText('discard_me')).not.toBeInTheDocument();

    // Click Edit Profile again -> Save Changes persists username
    await user.click(screen.getByRole('button', { name: /edit profile/i }));
    await user.type(screen.getByLabelText(/^username$/i), 'asha_rock');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText(/profile updated successfully/i)).toBeInTheDocument();
    expect(screen.getAllByText('asha_rock').length).toBeGreaterThan(0);
    expect(screen.getByText(`Full name: ${userAsha.name}`)).toBeInTheDocument();
  });

  it('provides minimal Test Customer and Test Admin quick login buttons on Login and Register pages', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/auth/demo`, async ({ request }) => {
        const body = (await request.json()) as { role: 'user' | 'admin' };
        const demoUser = body.role === 'admin' ? adminRoot : userAsha;
        return HttpResponse.json({
          data: {
            token: makeFakeJwt({ sub: demoUser.id, role: body.role }),
            user: demoUser,
          },
        });
      }),
    );

    const view = renderWithProviders(<AppRoutes />, { initialEntries: ['/register'] });
    expect(screen.getByRole('button', { name: /test customer/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /test admin/i })).toBeInTheDocument();
    view.unmount();

    renderWithProviders(<AppRoutes />, { initialEntries: ['/login'] });
    await user.click(screen.getByRole('button', { name: /test admin/i }));
    expect(await screen.findByText(/welcome back, root admin!/i)).toBeInTheDocument();
  });
});
