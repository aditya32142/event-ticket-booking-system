import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../api/client';
import type { EventDTO, EventSeatsPayloadDTO } from '../../api/types';
import { adminRoot, makeFakeJwt, userAsha } from '../../test/fixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { server } from '../../test/server';
import { AdminPage } from '../admin/AdminPage';
import { BookDialog } from './BookDialog';
import { EventCard } from './EventCard';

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

const tieredEvent: EventDTO = {
  id: 'evt-tiered-1',
  code: 'EV-TIER',
  name: 'Royal Philharmonic Live',
  venue: 'NCPA Grand Hall',
  organizerName: 'Eventix Live',
  category: 'concert',
  dateTime: '2026-12-28T19:00:00.000Z',
  ticketPrice: 500,
  startingPrice: 500,
  seatsAvailable: 4,
  totalSeats: 6,
  hasAssignedSeating: true,
  seatTiers: [
    { id: 't1', name: 'Regular', price: 500, color: '#64748b', availableCount: 1, totalCount: 2 },
    { id: 't2', name: 'Silver', price: 1000, color: '#6366f1', availableCount: 2, totalCount: 2 },
    { id: 't3', name: 'Gold', price: 2000, color: '#d97706', availableCount: 1, totalCount: 2 },
  ],
};

describe('Three-tier EventCard pricing, Interactive Seat Selection & Multi-Attendee Booking', () => {
  it('displays "Tickets from ₹X" with three tier badges and updates starting price when cheapest tier sells out', () => {
    const now = new Date('2026-12-12T10:00:00.000Z');
    const { rerender } = renderWithProviders(
      <EventCard event={tieredEvent} now={now} onBook={() => {}} />,
    );

    expect(screen.getByText(/tickets from ₹500\.00/i)).toBeInTheDocument();
    const tierList = screen.getByLabelText(/seat tier pricing/i);
    expect(within(tierList).getByText('Regular')).toBeInTheDocument();
    expect(within(tierList).getByText('Silver')).toBeInTheDocument();
    expect(within(tierList).getByText('Gold')).toBeInTheDocument();

    const regularSoldOut: EventDTO = {
      ...tieredEvent,
      startingPrice: 1000,
      seatTiers: [
        { id: 't1', name: 'Regular', price: 500, color: '#64748b', availableCount: 0, totalCount: 2 },
        { id: 't2', name: 'Silver', price: 1000, color: '#6366f1', availableCount: 2, totalCount: 2 },
        { id: 't3', name: 'Gold', price: 2000, color: '#d97706', availableCount: 1, totalCount: 2 },
      ],
    };

    rerender(<EventCard event={regularSoldOut} now={now} onBook={() => {}} />);
    expect(screen.getByText(/tickets from ₹1,000\.00/i)).toBeInTheDocument();
    expect(within(screen.getByLabelText(/seat tier pricing/i)).getByText('Sold out')).toBeInTheDocument();
  });

  it('completes Seat Selection -> Attendee Details ("Use my account details" for #1 only, optional phone) -> Review -> Confirm', async () => {
    signInCustomer();
    const user = userEvent.setup({ delay: null });
    let capturedBody: unknown = null;

    const seatsPayload: EventSeatsPayloadDTO = {
      event: tieredEvent,
      categories: tieredEvent.seatTiers!,
      seats: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          categoryId: 't1',
          categoryName: 'Regular',
          price: 500,
          color: '#64748b',
          rowLabel: 'A',
          seatNumber: 1,
          seatLabel: 'A1',
          status: 'available',
        },
        {
          id: '22222222-2222-4222-8222-222222222222',
          categoryId: 't1',
          categoryName: 'Regular',
          price: 500,
          color: '#64748b',
          rowLabel: 'A',
          seatNumber: 2,
          seatLabel: 'A2',
          status: 'booked',
        },
        {
          id: '33333333-3333-4333-8333-333333333333',
          categoryId: 't3',
          categoryName: 'Gold',
          price: 2000,
          color: '#d97706',
          rowLabel: 'C',
          seatNumber: 1,
          seatLabel: 'C1',
          status: 'available',
        },
      ],
    };

    server.use(
      http.get(`${API_BASE_URL}/events/${tieredEvent.id}/seats`, () =>
        HttpResponse.json({ data: seatsPayload }),
      ),
      http.post(`${API_BASE_URL}/events/${tieredEvent.id}/book`, async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json(
          {
            data: {
              id: 'bkg-seated-1',
              eventId: tieredEvent.id,
              ticketCode: 'ETX-SEAT778899',
              tickets: 2,
              unitPrice: 1250,
              totalPrice: 2500,
              status: 'confirmed',
              bookedAt: '2026-12-12T11:00:00.000Z',
              cancelledAt: null,
              canCancel: true,
              event: {
                id: tieredEvent.id,
                code: tieredEvent.code,
                name: tieredEvent.name,
                venue: tieredEvent.venue,
                category: tieredEvent.category,
                dateTime: tieredEvent.dateTime,
              },
            },
          },
          { status: 201 },
        );
      }),
    );

    renderWithProviders(<BookDialog event={tieredEvent} open={true} onOpenChange={() => {}} />);

    // Unavailable booked seat A2 is disabled
    const seatA2 = await screen.findByRole('button', { name: /seat a2/i });
    expect(seatA2).toBeDisabled();

    // Select A1 (Regular ₹500) + C1 (Gold ₹2,000) -> Total ₹2,500.00
    await user.click(screen.getByRole('button', { name: /seat a1/i }));
    await user.click(screen.getByRole('button', { name: /seat c1/i }));
    expect(screen.getByText(/total: ₹2,500\.00/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /continue to attendees/i }));

    // Use account details for Attendee 1 ONLY (Attendee 2 stays blank)
    expect(screen.getByText(/ticket details and live updates will be sent to your signed-in email/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /use my account details/i }));
    expect(screen.getByLabelText(/attendee 1 full name/i)).toHaveValue(userAsha.name);
    expect(screen.getByLabelText(/attendee 2 full name/i)).toHaveValue('');

    // Fill Attendee 2 (without optional phone) and add international phone on Attendee 1
    await user.type(screen.getByLabelText(/attendee 1 phone/i), '+91 98765 43210');
    await user.type(screen.getByLabelText(/attendee 2 full name/i), 'Rohan Verma');

    await user.click(screen.getByRole('button', { name: /review booking/i }));
    expect(screen.getByText(/₹2,500\.00/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByText(/2 seats reserved!/i)).toBeInTheDocument();
    expect(screen.getByText('ETX-SEAT778899')).toBeInTheDocument();

    expect(capturedBody).toEqual({
      selections: [
        {
          seatId: '11111111-1111-4111-8111-111111111111',
          attendeeName: 'Asha',
          attendeeEmail: 'asha@example.com',
          attendeePhone: '+91 98765 43210',
        },
        {
          seatId: '33333333-3333-4333-8333-333333333333',
          attendeeName: 'Rohan Verma',
          attendeeEmail: 'asha@example.com',
          attendeePhone: null,
        },
      ],
    });
  });

  it('allows Admin to configure seat layout via Manage seats modal', async () => {
    signInAdmin();
    const user = userEvent.setup({ delay: null });
    let savedLayout = false;

    server.use(
      http.get(`${API_BASE_URL}/events`, () => HttpResponse.json({ data: [tieredEvent] })),
      http.get(`${API_BASE_URL}/events/${tieredEvent.id}/seats`, () =>
        HttpResponse.json({
          data: {
            event: tieredEvent,
            categories: tieredEvent.seatTiers,
            seats: [],
          },
        }),
      ),
      http.put(`${API_BASE_URL}/events/${tieredEvent.id}/seat-layout`, () => {
        savedLayout = true;
        return HttpResponse.json({
          data: {
            event: tieredEvent,
            categories: tieredEvent.seatTiers,
            seats: [],
          },
        });
      }),
    );

    renderWithProviders(<AdminPage />);
    const manageButtons = await screen.findAllByRole('button', { name: /manage seats/i });
    await user.click(manageButtons[0]!);

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /save seat layout/i }));

    await waitFor(() => {
      expect(savedLayout).toBe(true);
    });
  });
});
