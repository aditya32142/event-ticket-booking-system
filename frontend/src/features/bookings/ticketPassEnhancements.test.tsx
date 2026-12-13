import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { ToastProvider } from '../../components/Toast';
import { server } from '../../test/server';
import { PublicPassPage } from './PublicPassPage';
import { TicketPassModal } from './TicketPassModal';

function renderWithRouter(ui: React.ReactElement, initialEntry = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <QueryClientProvider client={qc}>
        <ToastProvider>{ui}</ToastProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe('TicketPassModal & PublicPassPage enhancements (RED)', () => {
  it('TicketPassModal renders event image banner, seat details, and ticket type', () => {
    renderWithRouter(
      <TicketPassModal
        open
        onOpenChange={() => {}}
        booking={{
          id: 'b1',
          eventId: 'e1',
          ticketCode: 'ETX-9B270A0037',
          tickets: 2,
          unitPrice: 1499,
          totalPrice: 2998,
          status: 'confirmed',
          bookedAt: '2026-12-12T10:00:00.000Z',
          cancelledAt: null,
          checkedInAt: null,
          canCancel: true,
          items: [
            {
              id: 't1',
              seatId: 's1',
              seatLabel: 'C3',
              categoryName: 'Silver',
              unitPrice: 1499,
              attendeeName: 'Aditya Wattamwar',
              attendeeEmail: 'aditya@example.com',
              attendeePhone: null,
            },
            {
              id: 't2',
              seatId: 's2',
              seatLabel: 'C4',
              categoryName: 'Silver',
              unitPrice: 1499,
              attendeeName: 'Asha Sharma',
              attendeeEmail: 'aditya@example.com',
              attendeePhone: null,
            },
          ],
          event: {
            id: 'e1',
            code: 'CON-ROCK26',
            name: 'Midnight Symphony & Indie Rock Live',
            venue: 'JLN Outdoor Arena, New Delhi',
            organizerName: 'Eventix Live',
            category: 'concert',
            dateTime: '2026-12-18T14:49:00.000Z',
            imageUrl: 'https://example.com/concert-banner.jpg',
            hasAssignedSeating: true,
          },
        }}
      />,
    );

    const banner = screen.getByAltText(/midnight symphony & indie rock live banner/i) as HTMLImageElement;
    expect(banner.src).toContain('https://example.com/concert-banner.jpg');
    expect(screen.getByText(/event information/i)).toBeInTheDocument();
    expect(screen.getByText(/attendee & ticket details/i)).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText(/C3/)).toBeInTheDocument();
    expect(screen.getByText(/C4/)).toBeInTheDocument();
    expect(screen.getByText(/Aditya Wattamwar/)).toBeInTheDocument();
  });

  it('PublicPassPage renders original pass when scanning /pass/:ticketCode', async () => {
    server.use(
      http.get('http://localhost:3000/api/bookings/pass/ETX-9B270A0037', () =>
        HttpResponse.json({
          data: {
            id: 'b1',
            eventId: 'e1',
            ticketCode: 'ETX-9B270A0037',
            tickets: 1,
            unitPrice: 1499,
            totalPrice: 1499,
            status: 'confirmed',
            bookedAt: '2026-12-12T10:00:00.000Z',
            cancelledAt: null,
            checkedInAt: null,
            canCancel: false,
            attendeeName: 'Aditya Wattamwar',
            items: [
              {
                id: 't1',
                seatId: 's1',
                seatLabel: 'C3',
                categoryName: 'Silver',
                unitPrice: 1499,
                attendeeName: 'Aditya Wattamwar',
                attendeeEmail: 'aditya@example.com',
                attendeePhone: null,
              },
            ],
            event: {
              id: 'e1',
              code: 'CON-ROCK26',
              name: 'Midnight Symphony & Indie Rock Live',
              venue: 'JLN Outdoor Arena, New Delhi',
              organizerName: 'Eventix Live',
              category: 'concert',
              dateTime: '2026-12-18T14:49:00.000Z',
              imageUrl: 'https://example.com/concert-banner.jpg',
              hasAssignedSeating: true,
            },
          },
        }),
      ),
    );

    renderWithRouter(
      <Routes>
        <Route path="/pass/:ticketCode" element={<PublicPassPage />} />
      </Routes>,
      '/pass/ETX-9B270A0037',
    );

    expect((await screen.findAllByText(/Midnight Symphony & Indie Rock Live/i)).length).toBeGreaterThan(0);
    expect(screen.getByText(/Valid Confirmed Pass/i)).toBeInTheDocument();
    expect(screen.getAllByText('ETX-9B270A0037').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/C3/)).toBeInTheDocument();
  });
});
