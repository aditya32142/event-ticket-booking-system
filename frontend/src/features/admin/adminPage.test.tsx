import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../api/client';
import type { EventDTO } from '../../api/types';
import { adminRoot, eventOpen, eventSoldOut, makeFakeJwt } from '../../test/fixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { server } from '../../test/server';
import { AdminPage } from './AdminPage';

function signInAsAdmin() {
  window.localStorage.setItem(
    'eventix_session',
    JSON.stringify({ token: makeFakeJwt({ sub: adminRoot.id, role: 'admin' }), user: adminRoot }),
  );
}

describe('Admin Console (UI-18 to UI-21)', () => {
  it('UI-18: creates event and surfaces 409 EVENT_CODE_TAKEN inline on code field', async () => {
    signInAsAdmin();
    const user = userEvent.setup({ delay: null });
    let events: EventDTO[] = [eventOpen];
    let forceDuplicate = true;

    server.use(
      http.get(`${API_BASE_URL}/events`, () => HttpResponse.json({ data: events })),
      http.post(`${API_BASE_URL}/events`, async ({ request }) => {
        const body = (await request.json()) as {
          code: string;
          name: string;
          venue: string;
          category: EventDTO['category'];
          dateTime: string;
          ticketPrice: number;
          seatsAvailable: number;
        };
        if (forceDuplicate) {
          forceDuplicate = false;
          return HttpResponse.json(
            {
              error: {
                code: 'EVENT_CODE_TAKEN',
                message: 'Event code is already in use',
                details: [{ field: 'code', message: 'Event code is already in use' }],
              },
            },
            { status: 409 },
          );
        }
        const created: EventDTO = {
          id: 'evt-created-1',
          code: body.code.toUpperCase(),
          name: body.name,
          venue: body.venue,
          category: body.category,
          dateTime: body.dateTime,
          ticketPrice: body.ticketPrice,
          seatsAvailable: body.seatsAvailable,
          totalSeats: body.seatsAvailable,
        };
        events = [...events, created];
        return HttpResponse.json({ data: created }, { status: 201 });
      }),
    );

    renderWithProviders(<AdminPage />);
    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /\+ create event|create event/i }));
    const dialog = screen.getByRole('dialog');

    await user.type(within(dialog).getByLabelText(/event code/i), 'EV-OPEN');
    await user.type(within(dialog).getByLabelText(/event name/i), 'Summer Gala');
    await user.type(within(dialog).getByLabelText(/^venue/i), 'Grand Hall');
    await user.selectOptions(within(dialog).getByLabelText(/category/i), 'concert');
    await user.type(within(dialog).getByLabelText(/date & time/i), '2026-12-30T19:00');
    await user.type(within(dialog).getByLabelText(/ticket price/i), '149.50');
    await user.type(within(dialog).getByLabelText(/initial seats/i), '80');

    await user.click(within(dialog).getByRole('button', { name: /save event|create event/i }));
    expect(await within(dialog).findByText(/event code is already in use/i)).toBeInTheDocument();

    // Change code and resubmit -> succeeds
    const codeInput = within(dialog).getByLabelText(/event code/i);
    await user.clear(codeInput);
    await user.type(codeInput, 'EV-GALA');
    await user.click(within(dialog).getByRole('button', { name: /save event|create event/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await within(screen.getByRole('table')).findByText('EV-GALA')).toBeInTheDocument();
  }, 15000);

  it('UI-19: edits event with prefilled fields, read-only seats note, and omits seats from PUT body', async () => {
    signInAsAdmin();
    const user = userEvent.setup();
    let capturedBody: Record<string, unknown> | null = null;
    let currentEvent: EventDTO = { ...eventOpen };

    server.use(
      http.get(`${API_BASE_URL}/events`, () => HttpResponse.json({ data: [currentEvent] })),
      http.put(`${API_BASE_URL}/events/${eventOpen.id}`, async ({ request }) => {
        capturedBody = (await request.json()) as Record<string, unknown>;
        currentEvent = {
          ...currentEvent,
          name: String(capturedBody.name),
          venue: String(capturedBody.venue),
        };
        return HttpResponse.json({ data: currentEvent });
      }),
    );

    renderWithProviders(<AdminPage />);
    const table = await screen.findByRole('table');
    await user.click(within(table).getByRole('button', { name: /^edit$/i }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByLabelText(/event code/i)).toHaveValue(eventOpen.code);
    expect(within(dialog).getByLabelText(/event name/i)).toHaveValue(eventOpen.name);
    expect(within(dialog).getByLabelText(/total seat capacity/i)).toHaveValue(eventOpen.totalSeats);

    const nameInput = within(dialog).getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Indie Rock Night Deluxe');
    await user.click(within(dialog).getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(capturedBody).not.toBeNull();
    expect(capturedBody).not.toHaveProperty('seatsAvailable');
    expect(capturedBody).toMatchObject({ totalSeats: eventOpen.totalSeats });
    expect(await within(screen.getByRole('table')).findByText('Indie Rock Night Deluxe')).toBeInTheDocument();
  });

  it('UI-20: handles 409 EVENT_HAS_BOOKINGS on delete by keeping event and showing inline reason', async () => {
    signInAsAdmin();
    const user = userEvent.setup();

    server.use(
      http.get(`${API_BASE_URL}/events`, () => HttpResponse.json({ data: [eventOpen, eventSoldOut] })),
      http.delete(`${API_BASE_URL}/events/${eventOpen.id}`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_HAS_BOOKINGS',
              message: 'Cannot delete an event with existing bookings',
            },
          },
          { status: 409 },
        ),
      ),
    );

    renderWithProviders(<AdminPage />);
    const table = await screen.findByRole('table');
    const deleteButtons = within(table).getAllByRole('button', { name: /^delete$/i });
    const firstDeleteButton = deleteButtons[0];
    if (!firstDeleteButton) throw new Error('Expected Delete button');
    await user.click(firstDeleteButton);

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /confirm delete/i }));

    expect(
      await within(dialog).findByText(/cannot delete an event with existing bookings/i),
    ).toBeInTheDocument();
    expect(within(table).getByText('EV-OPEN')).toBeInTheDocument();
  });

  it('UI-21: adds seats and updates seatsAvailable and totalSeats in the list', async () => {
    signInAsAdmin();
    const user = userEvent.setup();
    let currentEvent: EventDTO = { ...eventOpen }; // 15 / 100

    server.use(
      http.get(`${API_BASE_URL}/events`, () => HttpResponse.json({ data: [currentEvent] })),
      http.post(`${API_BASE_URL}/events/${eventOpen.id}/add-seats`, async ({ request }) => {
        const body = (await request.json()) as { seats: number };
        currentEvent = {
          ...currentEvent,
          seatsAvailable: currentEvent.seatsAvailable + body.seats,
          totalSeats: currentEvent.totalSeats + body.seats,
        };
        return HttpResponse.json({ data: currentEvent });
      }),
    );

    renderWithProviders(<AdminPage />);
    const table = await screen.findByRole('table');
    await user.click(within(table).getByRole('button', { name: /add seats/i }));

    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/seats to add/i), '25');
    await user.click(within(dialog).getByRole('button', { name: /^add seats$/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const expectedSeats = `${eventOpen.seatsAvailable + 25} / ${eventOpen.totalSeats + 25}`;
    expect(await within(screen.getByRole('table')).findByText(expectedSeats)).toBeInTheDocument();
  });

  it('blocks creating an event with a past date and time client-side without calling API', async () => {
    signInAsAdmin();
    const user = userEvent.setup({ delay: null });
    let postCalled = false;

    server.use(
      http.get(`${API_BASE_URL}/events`, () => HttpResponse.json({ data: [eventOpen] })),
      http.post(`${API_BASE_URL}/events`, () => {
        postCalled = true;
        return HttpResponse.json({ data: eventOpen }, { status: 201 });
      }),
    );

    renderWithProviders(<AdminPage />);
    await waitFor(() => {
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /\+ create event|create event/i }));
    const dialog = screen.getByRole('dialog');

    await user.type(within(dialog).getByLabelText(/event code/i), 'EV-PAST99');
    await user.type(within(dialog).getByLabelText(/event name/i), 'Yesterday Show');
    await user.type(within(dialog).getByLabelText(/^venue/i), 'City Hall');
    await user.type(within(dialog).getByLabelText(/date & time/i), '2020-01-01T10:00');
    await user.type(within(dialog).getByLabelText(/ticket price/i), '100');
    await user.type(within(dialog).getByLabelText(/initial seats/i), '20');

    await user.click(within(dialog).getByRole('button', { name: /save event|create event/i }));
    expect(await within(dialog).findByText(/must be in the future/i)).toBeInTheDocument();
    expect(postCalled).toBe(false);
  }, 15000);
});
