import type { BookingDTO, EventDTO, UserDTO } from '../api/types';

export function makeFakeJwt(payload: { sub: string; role: 'user' | 'admin'; exp?: number }): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = payload.exp ?? Math.floor(Date.now() / 1000) + 24 * 60 * 60;
  const body = btoa(JSON.stringify({ sub: payload.sub, role: payload.role, exp }));
  return `${header}.${body}.sig`;
}

export const userAsha: UserDTO = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Asha',
  email: 'asha@example.com',
  role: 'user',
};

export const adminRoot: UserDTO = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Root Admin',
  email: 'admin@eventbooking.local',
  role: 'admin',
};

export const eventOpen: EventDTO = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  code: 'EV-OPEN',
  name: 'Indie Rock Night',
  venue: 'Metro Arena',
  organizerName: 'Eventix Live',
  category: 'concert',
  dateTime: '2026-12-25T18:00:00.000Z',
  ticketPrice: 19.99,
  seatsAvailable: 5,
  totalSeats: 10,
};

export const eventSoldOut: EventDTO = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  code: 'EV-SOLD',
  name: 'Championship Finals',
  venue: 'National Stadium',
  organizerName: 'Eventix Live',
  category: 'sports',
  dateTime: '2026-12-26T18:00:00.000Z',
  ticketPrice: 500,
  seatsAvailable: 0,
  totalSeats: 100,
};

export const eventStarted: EventDTO = {
  id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  code: 'EV-PAST',
  name: 'Morning Jazz',
  venue: 'City Hall',
  organizerName: 'Eventix Live',
  category: 'concert',
  dateTime: '2026-12-01T10:00:00.000Z',
  ticketPrice: 250,
  seatsAvailable: 8,
  totalSeats: 20,
};

export const bookingConfirmed: BookingDTO = {
  id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  eventId: eventOpen.id,
  ticketCode: 'ETX-CONF112233',
  tickets: 2,
  unitPrice: 19.99,
  totalPrice: 39.98,
  status: 'confirmed',
  bookedAt: '2026-12-11T10:00:00.000Z',
  cancelledAt: null,
  canCancel: true,
  event: {
    id: eventOpen.id,
    code: eventOpen.code,
    name: eventOpen.name,
    venue: eventOpen.venue,
    organizerName: eventOpen.organizerName,
    category: eventOpen.category,
    dateTime: eventOpen.dateTime,
  },
};

export const bookingCancelled: BookingDTO = {
  id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  eventId: eventOpen.id,
  ticketCode: 'ETX-CANC445566',
  tickets: 1,
  unitPrice: 19.99,
  totalPrice: 19.99,
  status: 'cancelled',
  bookedAt: '2026-12-10T10:00:00.000Z',
  cancelledAt: '2026-12-10T12:00:00.000Z',
  canCancel: false,
  event: {
    id: eventOpen.id,
    code: eventOpen.code,
    name: eventOpen.name,
    venue: eventOpen.venue,
    organizerName: eventOpen.organizerName,
    category: eventOpen.category,
    dateTime: eventOpen.dateTime,
  },
};

export const bookingStartedEvent: BookingDTO = {
  id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
  eventId: eventStarted.id,
  ticketCode: 'ETX-PAST778899',
  tickets: 1,
  unitPrice: 250,
  totalPrice: 250,
  status: 'confirmed',
  bookedAt: '2026-11-30T10:00:00.000Z',
  cancelledAt: null,
  canCancel: false,
  event: {
    id: eventStarted.id,
    code: eventStarted.code,
    name: eventStarted.name,
    venue: eventStarted.venue,
    organizerName: eventStarted.organizerName,
    category: eventStarted.category,
    dateTime: eventStarted.dateTime,
  },
};
