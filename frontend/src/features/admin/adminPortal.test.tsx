import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../App';
import { API_BASE_URL } from '../../api/client';
import { adminRoot, makeFakeJwt } from '../../test/fixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { server } from '../../test/server';

function signInAdmin() {
  window.localStorage.setItem(
    'eventix_session',
    JSON.stringify({ token: makeFakeJwt({ sub: adminRoot.id, role: 'admin' }), user: adminRoot }),
  );
}

describe('Dedicated Admin Portal, Metrics, Bookings & Customers Management', () => {
  it('shows Admin Dashboard metrics & Admin Sidebar without customer-only links on /', async () => {
    signInAdmin();
    server.use(
      http.get(`${API_BASE_URL}/admin/overview`, () =>
        HttpResponse.json({
          data: {
            metrics: {
              totalEvents: 9,
              upcomingEvents: 6,
              totalBookings: 8,
              confirmedBookings: 5,
              cancelledBookings: 3,
              registeredCustomers: 5,
              revenue: 12490,
            },
            recentBookings: [],
          },
        }),
      ),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/'] });

    const metricsSection = screen.getByLabelText(/administrative metrics/i);
    expect(await within(metricsSection).findByText('9')).toBeInTheDocument();
    expect(within(metricsSection).getByText('6')).toBeInTheDocument();
    expect(within(metricsSection).getByText('₹12,490.00')).toBeInTheDocument();

    // Admin sidebar has Admin routes and NO customer My Bookings / Discover & Follow
    const nav = screen.getByRole('navigation', { name: /main navigation/i });
    expect(within(nav).getByRole('link', { name: /admin dashboard/i })).toHaveAttribute('href', '/');
    expect(within(nav).getByRole('link', { name: /event management/i })).toHaveAttribute('href', '/admin');
    expect(within(nav).getByRole('link', { name: /booking management/i })).toHaveAttribute('href', '/admin/bookings');
    expect(within(nav).getByRole('link', { name: /customer management/i })).toHaveAttribute('href', '/admin/customers');
    expect(within(nav).queryByRole('link', { name: /my bookings/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/discover & follow live events/i)).not.toBeInTheDocument();
  });

  it('navigates to Booking Management (/admin/bookings) and Customer Management (/admin/customers)', async () => {
    signInAdmin();
    const user = userEvent.setup();

    server.use(
      http.get(`${API_BASE_URL}/admin/bookings`, () =>
        HttpResponse.json({
          data: [
            {
              id: 'b-1',
              ticketCode: 'ETX-ADMIN123',
              tickets: 2,
              totalPrice: 2998,
              status: 'confirmed',
              bookedAt: '2026-12-12T10:00:00.000Z',
              checkedInAt: null,
              customer: { id: 'u-1', name: 'Asha Sharma', email: 'asha@example.com', username: null },
              event: {
                id: 'e-1',
                code: 'CON-ROCK26',
                name: 'Midnight Symphony & Indie Rock Live',
                venue: 'JLN Arena',
                dateTime: '2026-12-25T18:00:00.000Z',
              },
              items: [
                {
                  id: 'i-1',
                  seatLabel: 'C3',
                  categoryName: 'Silver',
                  unitPrice: 1499,
                  attendeeName: 'Asha Sharma',
                  attendeeEmail: 'asha@example.com',
                  attendeePhone: null,
                },
              ],
            },
          ],
        }),
      ),
      http.get(`${API_BASE_URL}/admin/customers`, () =>
        HttpResponse.json({
          data: [
            {
              id: 'u-1',
              name: 'Asha Sharma',
              email: 'asha@example.com',
              username: 'asha_live',
              createdAt: '2026-12-11T10:00:00.000Z',
              totalBookings: 2,
              confirmedBookings: 1,
              totalSpent: 2998,
            },
          ],
        }),
      ),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/'] });

    const nav = await screen.findByRole('navigation', { name: /main navigation/i });
    await user.click(within(nav).getByRole('link', { name: /booking management/i }));
    expect(await screen.findByRole('heading', { name: /booking management/i })).toBeInTheDocument();
    expect(await screen.findByText('ETX-ADMIN123')).toBeInTheDocument();
    expect(screen.getByText('C3')).toBeInTheDocument();

    const nextNav = screen.getByRole('navigation', { name: /main navigation/i });
    await user.click(within(nextNav).getByRole('link', { name: /customer management/i }));
    expect(await screen.findByRole('heading', { name: /customer management/i })).toBeInTheDocument();
    expect(await screen.findByText('@asha_live')).toBeInTheDocument();
  });
});
