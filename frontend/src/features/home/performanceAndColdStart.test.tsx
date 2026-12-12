import { fireEvent, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { apiRequest } from '../../api/client';
import { EventImage } from '../../components/EventImage';
import { ServerWakeBanner } from '../../components/ServerWakeBanner';
import { EventCard } from '../events/EventCard';
import { HERO_SLIDES, getEventMedia } from '../../lib/eventMedia';
import { server } from '../../test/server';
import { MemoryRouter } from 'react-router-dom';

describe('Image loading performance & Render cold-start UX (RED)', () => {
  it('uses optimized .webp assets across HERO_SLIDES and getEventMedia', () => {
    for (const slide of HERO_SLIDES) {
      expect(slide.image).toMatch(/\.webp$/);
    }
    const media = getEventMedia({ code: 'TEST-1', category: 'concert' });
    expect(media.src).toMatch(/\.webp$/);
  });

  it('EventImage shows skeleton until loaded, sets explicit dimensions & priority, and handles errors gracefully', () => {
    const { rerender } = render(
      <EventImage
        src="/images/events/concert-1.webp"
        alt="Concert"
        gradient="from-slate-900 to-indigo-950"
      />,
    );

    expect(screen.getByTestId('event-image-skeleton')).toBeInTheDocument();
    const img = screen.getByAltText('Concert') as HTMLImageElement;
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('decoding')).toBe('async');
    expect(img.getAttribute('width')).toBeTruthy();
    expect(img.getAttribute('height')).toBeTruthy();

    fireEvent.load(img);
    expect(screen.queryByTestId('event-image-skeleton')).not.toBeInTheDocument();

    fireEvent.error(img);
    expect(screen.queryByAltText('Concert')).not.toBeInTheDocument();

    rerender(
      <EventImage
        src="/images/hero/concert-banner.webp"
        alt="Hero Concert"
        gradient="from-slate-900 to-indigo-950"
        priority
      />,
    );
    const heroImg = screen.getByAltText('Hero Concert');
    expect(heroImg.getAttribute('loading')).toBe('eager');
    expect(heroImg.getAttribute('fetchpriority')).toBe('high');
  });

  it('ServerWakeBanner renders a subtle loading indicator instead of yellow sleep banner', () => {
    const { rerender } = render(<ServerWakeBanner visible />);
    const status = screen.getByRole('status');
    expect(status.textContent).not.toMatch(/waking up the server from sleep/i);
    expect(status.textContent).toMatch(/connecting to server/i);
    expect(status.className).not.toContain('bg-amber-50');

    rerender(<ServerWakeBanner visible={false} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('apiRequest retries idempotent GET on 503/network error and throws clear offline message, without retrying POST', async () => {
    let getAttempts = 0;
    server.use(
      http.get('http://localhost:3000/api/flaky-get', () => {
        getAttempts += 1;
        if (getAttempts < 3) {
          return HttpResponse.json({ error: { code: 'UNAVAILABLE', message: 'Sleeping' } }, { status: 503 });
        }
        return HttpResponse.json({ data: { ok: true } });
      }),
    );

    const okResult = await apiRequest<{ ok: boolean }>('/flaky-get');
    expect(okResult).toEqual({ ok: true });
    expect(getAttempts).toBe(3);

    const postSpy = vi.fn(() => HttpResponse.error());
    server.use(http.post('http://localhost:3000/api/no-retry-post', postSpy));

    await expect(
      apiRequest('/no-retry-post', { method: 'POST', body: { tickets: 1 } }),
    ).rejects.toThrow(/unable to connect\. please check your internet connection or try again\./i);
    expect(postSpy).toHaveBeenCalledTimes(1);
  });

  it('EventCard forwards priority prop to EventImage for above-the-fold cards', () => {
    render(
      <MemoryRouter>
        <EventCard
          event={{
            id: 'e1',
            code: 'PRIO-1',
            name: 'Priority Concert',
            venue: 'Arena',
            category: 'concert',
            dateTime: '2026-12-25T18:00:00.000Z',
            ticketPrice: 999,
            seatsAvailable: 10,
            totalSeats: 20,
          }}
          now={new Date('2026-12-12T10:00:00.000Z')}
          onBook={() => {}}
          priority
        />
      </MemoryRouter>,
    );
    const img = screen.getByRole('img', { name: /priority concert/i });
    expect(img.getAttribute('loading')).toBe('eager');
    expect(img.getAttribute('fetchpriority')).toBe('high');
  });
});
