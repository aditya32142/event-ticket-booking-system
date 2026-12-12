import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from '../../components/Toast';
import { PortalLayout } from '../../components/PortalLayout';
import { AccountPage } from '../account/AccountPage';
import { AuthProvider } from '../auth/AuthContext';
import { AuthShell } from '../auth/AuthShell';
import { DemoLoginButtons } from '../auth/DemoLoginButtons';
import { EventFormDialog } from './EventFormDialog';
import { ManageSeatsDialog } from './ManageSeatsDialog';
import { makeFakeJwt } from '../../test/fixtures';
import { server } from '../../test/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

function makeWrapper(initialRoute = '/') {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <MemoryRouter initialEntries={[initialRoute]}>
        <QueryClientProvider client={qc}>
          <ToastProvider>
            <AuthProvider>{children}</AuthProvider>
          </ToastProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );
  };
}

describe('Admin & Account enhancements (RED)', () => {
  it('renders Edit Profile Cancel button in red', async () => {
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({
        token: makeFakeJwt({ sub: 'u1', role: 'user' }),
        user: {
          id: 'u1',
          name: 'Asha',
          email: 'asha@example.com',
          username: 'asha_live',
          role: 'user',
        },
      }),
    );
    server.use(
      http.get('http://localhost:3000/api/auth/me', () =>
        HttpResponse.json({
          data: {
            id: 'u1',
            name: 'Asha',
            email: 'asha@example.com',
            username: 'asha_live',
            role: 'user',
          },
        }),
      ),
      http.get('http://localhost:3000/api/bookings/me', () =>
        HttpResponse.json({ data: [] }),
      ),
      http.get('http://localhost:3000/api/follows/me', () =>
        HttpResponse.json({ data: { eventIds: [], organizerNames: [] } }),
      ),
    );

    const Wrapper = makeWrapper('/account');
    render(
      <Wrapper>
        <AccountPage />
      </Wrapper>,
    );

    const editBtn = await screen.findByRole('button', { name: /edit profile/i });
    await userEvent.click(editBtn);

    const cancelBtn = screen.getByRole('button', { name: /^cancel$/i });
    expect(cancelBtn.className).toMatch(/rose|red/);
  });

  it('renders Toast container above modal dialogs (z-[100])', () => {
    function Trigger() {
      const { showToast } = useToast();
      return (
        <button type="button" onClick={() => showToast('Visible toast')}>
          Show
        </button>
      );
    }
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    const liveRegion = document.querySelector('[aria-live="polite"]');
    expect(liveRegion?.className).toContain('z-[100]');
  });

  it('ManageSeatsDialog preserves blocked seat state and auto-closes on Save Seat Layout with event-named toast', async () => {
    const onClose = vi.fn();
    let seatStatus: 'available' | 'blocked' = 'available';

    const mockEvent = {
      id: 'evt-1',
      code: 'ROCK-26',
      name: 'Midnight Symphony',
      venue: 'JLN Arena',
      category: 'concert' as const,
      dateTime: '2026-12-25T18:00:00.000Z',
      ticketPrice: 999,
      seatsAvailable: 2,
      totalSeats: 2,
      hasAssignedSeating: true,
    };

    const makeSeatsPayload = () => ({
      event: { ...mockEvent, seatsAvailable: seatStatus === 'blocked' ? 1 : 2 },
      categories: [
        { id: 'cat-1', name: 'Regular', price: 999, color: '#64748b', availableCount: seatStatus === 'blocked' ? 1 : 2, totalCount: 2 },
      ],
      seats: [
        { id: 's-1', categoryId: 'cat-1', categoryName: 'Regular', price: 999, color: '#64748b', rowLabel: 'A', seatNumber: 1, seatLabel: 'A1', status: seatStatus },
        { id: 's-2', categoryId: 'cat-1', categoryName: 'Regular', price: 999, color: '#64748b', rowLabel: 'A', seatNumber: 2, seatLabel: 'A2', status: 'available' as const },
      ],
    });

    server.use(
      http.get('http://localhost:3000/api/events/evt-1/seats', () =>
        HttpResponse.json({ data: makeSeatsPayload() }),
      ),
      http.patch('http://localhost:3000/api/events/evt-1/seats/status', async () => {
        seatStatus = 'blocked';
        return HttpResponse.json({ data: makeSeatsPayload() });
      }),
      http.put('http://localhost:3000/api/events/evt-1/seat-layout', async () =>
        HttpResponse.json({ data: makeSeatsPayload() }),
      ),
    );

    const Wrapper = makeWrapper('/admin');
    render(
      <Wrapper>
        <ManageSeatsDialog event={mockEvent} onClose={onClose} />
      </Wrapper>,
    );

    const seatA1 = await screen.findByRole('button', { name: 'A1' });
    await userEvent.click(seatA1);
    await userEvent.click(screen.getByRole('button', { name: /^block selected$/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'A1' }).getAttribute('data-status')).toBe('blocked');
    });

    await userEvent.click(screen.getByRole('button', { name: /save seat layout/i }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByText(/successfully saved seat layout for midnight symphony/i),
    ).toBeInTheDocument();
  });

  it('PortalLayout shows admin-specific empty notification message for admin role', async () => {
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({
        token: makeFakeJwt({ sub: 'a1', role: 'admin' }),
        user: { id: 'a1', name: 'Demo Admin', email: 'admin@eventix.app', role: 'admin' },
      }),
    );
    server.use(
      http.get('http://localhost:3000/api/auth/me', () =>
        HttpResponse.json({
          data: { id: 'a1', name: 'Demo Admin', email: 'admin@eventix.app', role: 'admin' },
        }),
      ),
      http.get('http://localhost:3000/api/notifications', () =>
        HttpResponse.json({ data: { notifications: [], unreadCount: 0 } }),
      ),
    );

    const Wrapper = makeWrapper('/');
    render(
      <Wrapper>
        <PortalLayout>
          <div>Admin body</div>
        </PortalLayout>
      </Wrapper>,
    );

    const bell = await screen.findByRole('button', { name: /notifications/i });
    await userEvent.click(bell);

    expect(await screen.findByText(/no admin alerts yet/i)).toBeInTheDocument();
  });

  it('EventFormDialog lets admin configure event picture and edit seat capacity for GA events', async () => {
    const updateSpy = vi.fn();
    server.use(
      http.put('http://localhost:3000/api/events/evt-ga', async ({ request }) => {
        const body = await request.json();
        updateSpy(body);
        return HttpResponse.json({
          data: {
            id: 'evt-ga',
            code: 'GA-1',
            name: 'GA Meetup',
            venue: 'Hall',
            category: 'conference',
            dateTime: '2026-12-28T18:00:00.000Z',
            ticketPrice: 0,
            seatsAvailable: 140,
            totalSeats: 150,
            hasAssignedSeating: false,
            imageUrl: 'https://example.com/custom.jpg',
          },
        });
      }),
    );

    const Wrapper = makeWrapper('/admin');
    render(
      <Wrapper>
        <EventFormDialog
          open
          onOpenChange={() => {}}
          event={{
            id: 'evt-ga',
            code: 'GA-1',
            name: 'GA Meetup',
            venue: 'Hall',
            category: 'conference',
            dateTime: '2026-12-28T18:00:00.000Z',
            ticketPrice: 0,
            seatsAvailable: 90,
            totalSeats: 100,
            hasAssignedSeating: false,
          }}
        />
      </Wrapper>,
    );

    const imageInput = screen.getByLabelText(/event image url/i);
    await userEvent.type(imageInput, 'https://example.com/custom.jpg');

    const capacityInput = screen.getByLabelText(/total seat capacity/i);
    await userEvent.clear(capacityInput);
    await userEvent.type(capacityInput, '150');

    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          imageUrl: 'https://example.com/custom.jpg',
          totalSeats: 150,
        }),
      );
    });
  });

  it('EventFormDialog allows editing total seat capacity for assigned-seating events too', async () => {
    const updateSpy = vi.fn();
    server.use(
      http.put('http://localhost:3000/api/events/evt-assigned', async ({ request }) => {
        const body = await request.json();
        updateSpy(body);
        return HttpResponse.json({
          data: {
            id: 'evt-assigned',
            code: 'CON-ROCK26',
            name: 'Midnight Symphony',
            venue: 'JLN Arena',
            category: 'concert',
            dateTime: '2026-12-28T18:00:00.000Z',
            ticketPrice: 999,
            seatsAvailable: 34,
            totalSeats: 36,
            hasAssignedSeating: true,
          },
        });
      }),
    );

    const Wrapper = makeWrapper('/admin');
    render(
      <Wrapper>
        <EventFormDialog
          open
          onOpenChange={() => {}}
          event={{
            id: 'evt-assigned',
            code: 'CON-ROCK26',
            name: 'Midnight Symphony',
            venue: 'JLN Arena',
            category: 'concert',
            dateTime: '2026-12-28T18:00:00.000Z',
            ticketPrice: 999,
            seatsAvailable: 28,
            totalSeats: 30,
            hasAssignedSeating: true,
          }}
        />
      </Wrapper>,
    );

    const capacityInput = screen.getByLabelText(/total seat capacity/i);
    await userEvent.clear(capacityInput);
    await userEvent.type(capacityInput, '36');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(expect.objectContaining({ totalSeats: 36 }));
    });
  });

  it('AuthShell uses natural concert photography without heavy purple wash, and DemoLoginButtons show Quick Demo Access with prominent icons', () => {
    const Wrapper = makeWrapper('/login');
    render(
      <Wrapper>
        <AuthShell>
          <DemoLoginButtons onError={() => {}} />
        </AuthShell>
      </Wrapper>,
    );

    const bannerImg = document.querySelector('aside img');
    expect(bannerImg?.className).not.toContain('mix-blend-luminosity');
    expect(bannerImg?.className).not.toContain('opacity-25');

    expect(screen.getByText(/quick demo access/i)).toBeInTheDocument();
    const customerBtn = screen.getByRole('button', { name: /test customer/i });
    const adminBtn = screen.getByRole('button', { name: /test admin/i });
    expect(customerBtn.className).toContain('bg-violet-600');
    expect(adminBtn.className).toContain('bg-slate-900');
    expect(customerBtn.querySelector('svg')).toBeTruthy();
    expect(adminBtn.querySelector('svg')).toBeTruthy();
  });
});
