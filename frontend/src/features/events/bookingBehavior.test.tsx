import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventCard } from './EventCard';
import { BookDialog } from './BookDialog';
import { eventOpen, eventSoldOut } from '../../test/fixtures';
import { renderWithProviders } from '../../test/renderWithProviders';
import { useNow } from '../../lib/useNow';
import type { EventDTO } from '../../api/types';

function LiveEventCardHarness({ evt }: { evt: EventDTO }) {
  const now = useNow(30_000);
  return <EventCard event={evt} now={now} onBook={() => {}} />;
}

describe('EventCard & BookDialog F-first behavior (UI-09, UI-10, UI-11)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('UI-09: sold-out event renders disabled Book button labelled "Sold out"', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();
    renderWithProviders(
      <EventCard
        event={eventSoldOut}
        now={new Date('2026-12-20T10:00:00.000Z')}
        onBook={onBook}
      />,
    );

    const btn = screen.getByRole('button', { name: /sold out/i });
    expect(btn).toBeDisabled();
    await user.click(btn);
    expect(onBook).not.toHaveBeenCalled();
  });

  it('UI-10: started event is disabled ("Started") and future event disables automatically when clock passes start', () => {
    vi.useFakeTimers();
    const startNow = new Date('2026-12-20T10:00:00.000Z');
    vi.setSystemTime(startNow);

    const evtAtNow: EventDTO = { ...eventOpen, id: 'at-now', dateTime: '2026-12-20T10:00:00.000Z' };
    const evtAhead: EventDTO = {
      ...eventOpen,
      id: 'ahead',
      name: 'Future Gig',
      dateTime: '2026-12-20T10:00:10.000Z',
    };

    renderWithProviders(
      <>
        <LiveEventCardHarness evt={evtAtNow} />
        <LiveEventCardHarness evt={evtAhead} />
      </>,
    );

    const buttonsBefore = screen.getAllByRole('button');
    expect(buttonsBefore[0]).toBeDisabled();
    expect(buttonsBefore[0]).toHaveTextContent(/started/i);
    expect(buttonsBefore[1]).toBeEnabled();
    expect(buttonsBefore[1]).toHaveTextContent(/book/i);

    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    const buttonsAfter = screen.getAllByRole('button');
    expect(buttonsAfter[1]).toBeDisabled();
    expect(buttonsAfter[1]).toHaveTextContent(/started/i);
  });

  it('UI-11: ticket stepper clamps between 1 and seatsAvailable, disables Confirm on invalid input, and shows exact total', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <BookDialog event={{ ...eventOpen, seatsAvailable: 5, ticketPrice: 19.99 }} open={true} onOpenChange={() => {}} />,
    );

    const input = screen.getByLabelText(/^tickets$/i);
    const minus = screen.getByRole('button', { name: /decrease tickets/i });
    const plus = screen.getByRole('button', { name: /increase tickets/i });
    const confirm = screen.getByRole('button', { name: /confirm booking/i });

    expect(input).toHaveValue('1');
    await user.click(minus);
    expect(input).toHaveValue('1');

    for (let i = 0; i < 6; i += 1) {
      await user.click(plus);
    }
    expect(input).toHaveValue('5');

    for (const bad of ['0', '2.5', 'abc']) {
      await user.clear(input);
      await user.type(input, bad);
      expect(confirm).toBeDisabled();
    }

    await user.clear(input);
    await user.type(input, '3');
    expect(confirm).toBeEnabled();
    expect(screen.getByText(/59\.97/)).toBeInTheDocument();
  });
});
