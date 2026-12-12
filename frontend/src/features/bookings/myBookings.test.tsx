import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../api/client';
import {
  bookingConfirmed,
  makeFakeJwt,
  userAsha,
} from '../../test/fixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { server } from '../../test/server';
import { MyBookingsPage } from './MyBookingsPage';

function signInAsUser() {
  window.localStorage.setItem(
    'eventix_session',
    JSON.stringify({ token: makeFakeJwt({ sub: userAsha.id, role: 'user' }), user: userAsha }),
  );
}

describe('My Bookings Page (UI-14 to UI-16)', () => {
  it('UI-15 (F-first): renders Cancel button ONLY when booking.canCancel is true', async () => {
    signInAsUser();
    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByText('EV-PAST')).toBeInTheDocument();
    const cancelButtons = screen.getAllByRole('button', { name: /^cancel$/i });
    expect(cancelButtons).toHaveLength(1);
  });

  it('UI-14: displays booking rows newest first and shows empty state with link to dashboard', async () => {
    signInAsUser();
    const { unmount } = renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByText('EV-PAST')).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('EV-OPEN');
    expect(items[2]).toHaveTextContent('EV-PAST');
    expect(screen.getAllByText(/^confirmed$/i)).toHaveLength(2);
    const cancelledBadge = screen.getByText(/^cancelled$/i);
    expect(cancelledBadge).toBeInTheDocument();
    expect(cancelledBadge.className).toContain('rose');
    unmount();

    server.use(http.get(`${API_BASE_URL}/bookings/me`, () => HttpResponse.json({ data: [] })));
    renderWithProviders(<MyBookingsPage />);
    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });

  it('UI-16: opens confirmation dialog, cancels booking on confirm, and handles 409 ALREADY_CANCELLED', async () => {
    signInAsUser();
    const user = userEvent.setup();
    let cancelled = false;
    let forceConflict = false;

    server.use(
      http.get(`${API_BASE_URL}/bookings/me`, () =>
        HttpResponse.json({
          data: [
            cancelled
              ? { ...bookingConfirmed, status: 'cancelled', canCancel: false, cancelledAt: '2026-12-11T12:00:00.000Z' }
              : bookingConfirmed,
          ],
        }),
      ),
      http.post(`${API_BASE_URL}/bookings/${bookingConfirmed.id}/cancel`, () => {
        if (forceConflict) {
          cancelled = true;
          return HttpResponse.json(
            { error: { code: 'ALREADY_CANCELLED', message: 'Booking is already cancelled' } },
            { status: 409 },
          );
        }
        cancelled = true;
        return HttpResponse.json({
          data: {
            ...bookingConfirmed,
            status: 'cancelled',
            canCancel: false,
            cancelledAt: '2026-12-11T12:00:00.000Z',
          },
        });
      }),
    );

    const first = renderWithProviders(<MyBookingsPage />);
    await user.click(await screen.findByRole('button', { name: /^cancel$/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /^cancel$/i })).not.toBeInTheDocument();
    });
    const cancelledBadge = screen.getByText(/^cancelled$/i);
    expect(cancelledBadge).toBeInTheDocument();
    expect(cancelledBadge.className).toContain('rose');
    first.unmount();

    // Repeat with 409 ALREADY_CANCELLED
    cancelled = false;
    forceConflict = true;
    renderWithProviders(<MyBookingsPage />);
    await user.click(await screen.findByRole('button', { name: /^cancel$/i }));
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    expect(await screen.findByText(/already cancelled/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /^cancel$/i })).not.toBeInTheDocument();
    });
  });
});
