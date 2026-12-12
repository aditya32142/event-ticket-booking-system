import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { API_BASE_URL } from '../../api/client';
import { server } from '../../test/server';
import { renderWithProviders } from '../../test/renderWithProviders';
import { bookingConfirmed, eventOpen, eventSoldOut, makeFakeJwt, userAsha } from '../../test/fixtures';
import { ExploreEventsPage } from './ExploreEventsPage';

function signInAsUser() {
  window.localStorage.setItem(
    'eventix_session',
    JSON.stringify({ token: makeFakeJwt({ sub: userAsha.id, role: 'user' }), user: userAsha }),
  );
}

describe('Dashboard, Search & Booking flow (UI-06 to UI-08, UI-12, UI-13)', () => {
  it('UI-06: renders loading skeleton, event cards, empty state, and working error retry', async () => {
    signInAsUser();
    const user = userEvent.setup();
    let failFirst = true;

    server.use(
      http.get(`${API_BASE_URL}/events`, () => {
        if (failFirst) {
          failFirst = false;
          return HttpResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Database down' } },
            { status: 500 },
          );
        }
        return HttpResponse.json({ data: [eventOpen, eventSoldOut] });
      }),
    );

    renderWithProviders(<ExploreEventsPage />);
    expect(screen.getByLabelText(/loading events/i)).toBeInTheDocument();

    expect(await screen.findByText(/database down/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));

    const explore = screen.getByRole('region', { name: /explore upcoming events/i });
    expect(await within(explore).findByText('Indie Rock Night')).toBeInTheDocument();
    expect(within(explore).getByText('Metro Arena')).toBeInTheDocument();
    expect(within(explore).getByText(/few seats left/i)).toBeInTheDocument();
    expect(within(explore).getByText(/19\.99/)).toBeInTheDocument();
  });

  it('UI-07: filters events via search API, blocks invalid range, and clears filters', async () => {
    signInAsUser();
    const user = userEvent.setup();
    const searchSpy = vi.fn();

    server.use(
      http.get(`${API_BASE_URL}/events/search`, ({ request }) => {
        const url = new URL(request.url);
        searchSpy(Object.fromEntries(url.searchParams.entries()));
        if (url.searchParams.get('name') === 'zzz') {
          return HttpResponse.json({ data: [] });
        }
        return HttpResponse.json({ data: [eventOpen] });
      }),
    );

    renderWithProviders(<ExploreEventsPage />);
    const explore = screen.getByRole('region', { name: /explore upcoming events/i });
    expect(await within(explore).findByText('Indie Rock Night')).toBeInTheDocument();

    // Invalid min > max price blocked without calling search
    await user.type(screen.getByLabelText(/min price/i), '500');
    await user.type(screen.getByLabelText(/max price/i), '100');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));
    expect(await screen.findByText(/minimum price cannot exceed maximum price/i)).toBeInTheDocument();
    expect(searchSpy).not.toHaveBeenCalled();

    // Valid search with no match shows empty state
    await user.clear(screen.getByLabelText(/min price/i));
    await user.clear(screen.getByLabelText(/max price/i));
    await user.type(screen.getByLabelText(/event name/i), 'zzz');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    expect(await screen.findByText(/no matching events found/i)).toBeInTheDocument();
    expect(searchSpy).toHaveBeenCalledWith({ name: 'zzz' });

    // Clear restores full list
    await user.click(screen.getAllByRole('button', { name: /clear/i })[0]!);
    expect(await screen.findByText('Championship Finals')).toBeInTheDocument();
  });

  it('UI-08 & UI-12: opens BookDialog, submits tickets, shows toast, and refreshes events', async () => {
    signInAsUser();
    const user = userEvent.setup();
    let seats = 5;

    server.use(
      http.get(`${API_BASE_URL}/events`, () =>
        HttpResponse.json({ data: [{ ...eventOpen, seatsAvailable: seats }] }),
      ),
      http.post(`${API_BASE_URL}/events/${eventOpen.id}/book`, async ({ request }) => {
        const body = (await request.json()) as { tickets: number };
        seats -= body.tickets;
        return HttpResponse.json(
          { data: { ...bookingConfirmed, tickets: body.tickets } },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<ExploreEventsPage />);
    await user.click(await screen.findByRole('button', { name: /^book$/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/booked 2 ticket/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/3 of 10 left/i)).toBeInTheDocument();
    });
  });

  it('UI-13: handles 409 INSUFFICIENT_SEATS (drops stepper max) and 409 SOLD_OUT', async () => {
    signInAsUser();
    const user = userEvent.setup();
    let mode: 'insufficient' | 'soldout' = 'insufficient';

    server.use(
      http.post(`${API_BASE_URL}/events/${eventOpen.id}/book`, () => {
        if (mode === 'insufficient') {
          return HttpResponse.json(
            {
              error: {
                code: 'INSUFFICIENT_SEATS',
                message: 'Only 3 seats available',
                details: [{ field: 'tickets', message: 'Only 3 seats available', seatsAvailable: 3 }],
              },
            },
            { status: 409 },
          );
        }
        return HttpResponse.json(
          { error: { code: 'SOLD_OUT', message: 'Event is sold out' } },
          { status: 409 },
        );
      }),
    );

    renderWithProviders(<ExploreEventsPage />);
    await user.click(await screen.findByRole('button', { name: /^book$/i }));

    const input = screen.getByLabelText(/^tickets$/i);
    await user.clear(input);
    await user.type(input, '5');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/only 3 seats available/i)).toBeInTheDocument();
    expect(input).toHaveValue('3');

    mode = 'soldout';
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByText(/event is sold out/i)).toBeInTheDocument();
  });
});
