import { http, HttpResponse } from 'msw';
import { API_BASE_URL } from '../api/client';
import {
  adminRoot,
  bookingCancelled,
  bookingConfirmed,
  bookingStartedEvent,
  eventOpen,
  eventSoldOut,
  makeFakeJwt,
  userAsha,
} from './fixtures';

export const defaultHandlers = [
  http.post(`${API_BASE_URL}/auth/register`, async ({ request }) => {
    const body = (await request.json()) as { name: string; email: string };
    return HttpResponse.json(
      {
        data: {
          user: {
            id: userAsha.id,
            name: body.name,
            email: body.email.toLowerCase(),
            role: 'user',
          },
        },
      },
      { status: 201 },
    );
  }),

  http.post(`${API_BASE_URL}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string };
    if (body.email === adminRoot.email && body.password === 'AdminPassword123!') {
      return HttpResponse.json({
        data: {
          token: makeFakeJwt({ sub: adminRoot.id, role: 'admin' }),
          user: adminRoot,
        },
      });
    }
    if (body.email === userAsha.email && body.password === 'Password123!') {
      return HttpResponse.json({
        data: {
          token: makeFakeJwt({ sub: userAsha.id, role: 'user' }),
          user: userAsha,
        },
      });
    }
    return HttpResponse.json(
      {
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      },
      { status: 401 },
    );
  }),

  http.get(`${API_BASE_URL}/events`, () => {
    return HttpResponse.json({ data: [eventOpen, eventSoldOut] });
  }),

  http.get(`${API_BASE_URL}/events/search`, () => {
    return HttpResponse.json({ data: [eventOpen, eventSoldOut] });
  }),

  http.get(`${API_BASE_URL}/bookings/me`, () => {
    return HttpResponse.json({
      data: [bookingConfirmed, bookingCancelled, bookingStartedEvent],
    });
  }),
];
