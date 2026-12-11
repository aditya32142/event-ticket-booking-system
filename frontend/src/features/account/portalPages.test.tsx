import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../App';
import { API_BASE_URL } from '../../api/client';
import { assignUniqueEventMedia } from '../../lib/eventMedia';
import { adminRoot, makeFakeJwt, userAsha } from '../../test/fixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { server } from '../../test/server';

describe('Portal UI Refinements, Support & Account Profile', () => {
  it('removes Concurrency Trust & misleading badges, hides carousel from dashboard, and shows numeric ₹0.00 spend when empty', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({ token: makeFakeJwt({ sub: userAsha.id, role: 'user' }), user: userAsha }),
    );
    server.use(http.get(`${API_BASE_URL}/bookings/me`, () => HttpResponse.json({ data: [] })));

    renderWithProviders(<AppRoutes />, { initialEntries: ['/'] });

    expect(await screen.findByText(/welcome back, asha!/i)).toBeInTheDocument();
    expect(screen.queryByText(/concurrency trust/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/verified customer account/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/live seat sync/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: /featured event promotions/i }),
    ).not.toBeInTheDocument();

    const stats = screen.getByLabelText(/booking statistics/i);
    expect(await within(stats).findByText(/0\.00/)).toBeInTheDocument();
    expect(within(stats).queryByText('Free')).not.toBeInTheDocument();

    // Only one accessible Logout button in sticky sidebar
    expect(screen.getAllByRole('button', { name: /logout/i })).toHaveLength(1);

    // Collapse & expand sidebar toggle works cleanly
    await user.click(screen.getByRole('button', { name: /collapse sidebar/i }));
    expect(screen.getByRole('button', { name: /expand sidebar/i })).toBeInTheDocument();
  });

  it('renders dedicated /account profile page cleanly without verified badge or duplicate logout', async () => {
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({ token: makeFakeJwt({ sub: adminRoot.id, role: 'admin' }), user: adminRoot }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/account'] });

    expect(await screen.findByRole('heading', { name: /my account/i })).toBeInTheDocument();
    expect(screen.getByText(adminRoot.email)).toBeInTheDocument();
    expect(screen.getByText(/administrator account/i)).toBeInTheDocument();
    expect(screen.queryByText(/verified member/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /sign out of session/i })).not.toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getByRole('link', { name: /admin console/i })).toHaveAttribute(
      'href',
      '/admin',
    );
  });

  it('renders working Support page inside portal shell and assigns distinct photos per event', async () => {
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({ token: makeFakeJwt({ sub: userAsha.id, role: 'user' }), user: userAsha }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/info/support'] });
    expect(await screen.findByRole('heading', { name: /customer & organizer support/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send support request/i })).toBeInTheDocument();

    const mediaMap = assignUniqueEventMedia([
      { id: '1', code: 'EV-1', name: 'Event 1', category: 'concert' },
      { id: '2', code: 'EV-2', name: 'Event 2', category: 'concert' },
      { id: '3', code: 'EV-3', name: 'Event 3', category: 'concert' },
      { id: '4', code: 'EV-4', name: 'Event 4', category: 'concert' },
    ]);
    const uniqueSrcs = new Set([...mediaMap.values()].map((m) => m.src));
    expect(uniqueSrcs.size).toBe(4);
  });
});
