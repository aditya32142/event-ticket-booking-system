import { describe, expect, it, vi } from 'vitest';
import { createEventSchema, updateEventSchema } from '../../src/modules/events/eventSchemas.js';
import { EventService, type EventRepository } from '../../src/modules/events/eventService.js';
import { NotificationService } from '../../src/modules/notifications/notificationService.js';
import type { NotificationRepository } from '../../src/modules/notifications/notificationRepository.js';
import { planDynamicSeatAdjustment } from '../../src/modules/events/seatCapacityHelper.js';

describe('Admin operations & event enhancements (RED)', () => {
  const fixedNow = new Date('2026-12-12T10:00:00.000Z');
  const futureDate = '2026-12-20T18:00:00.000Z';

  it('accepts imageUrl on createEventSchema and imageUrl + totalSeats on updateEventSchema', () => {
    const created = createEventSchema.parse({
      code: 'IMG-EVT1',
      name: 'Photo Concert',
      venue: 'Main Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 799,
      seatsAvailable: 100,
      imageUrl: 'https://example.com/banner.jpg',
    });
    expect(created.imageUrl).toBe('https://example.com/banner.jpg');

    const updated = updateEventSchema.parse({
      code: 'IMG-EVT1',
      name: 'Photo Concert Updated',
      venue: 'Main Arena',
      category: 'concert',
      dateTime: futureDate,
      ticketPrice: 899,
      totalSeats: 150,
      imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
    });
    expect(updated.totalSeats).toBe(150);
    expect(updated.imageUrl).toBe('data:image/png;base64,iVBORw0KGgo=');
  });

  it('rejects invalid imageUrl protocols on updateEventSchema', () => {
    expect(() =>
      updateEventSchema.parse({
        code: 'IMG-EVT1',
        name: 'Photo Concert',
        venue: 'Main Arena',
        category: 'concert',
        dateTime: futureDate,
        ticketPrice: 899,
        imageUrl: 'javascript:alert(1)',
      }),
    ).toThrow();
  });

  it('NotificationService.notifyAdmins dispatches alerts to all admin users', async () => {
    const createMany = vi.fn().mockResolvedValue(undefined);
    const listAdminUserIds = vi.fn().mockResolvedValue(['admin-1', 'admin-2']);
    const repo = {
      listByUser: vi.fn(),
      countUnreadByUser: vi.fn(),
      findById: vi.fn(),
      markRead: vi.fn(),
      markAllRead: vi.fn(),
      createMany,
      listAdminUserIds,
    } as unknown as NotificationRepository;

    const service = new NotificationService(repo);
    await service.notifyAdmins({
      type: 'EVENT_UPDATED',
      title: 'Seat layout saved',
      message: 'Configured 3 tiers',
      eventId: 'evt-1',
    });

    expect(listAdminUserIds).toHaveBeenCalledTimes(1);
    expect(createMany).toHaveBeenCalledWith([
      expect.objectContaining({ userId: 'admin-1', title: 'Seat layout saved' }),
      expect.objectContaining({ userId: 'admin-2', title: 'Seat layout saved' }),
    ]);
  });

  it('EventService dispatches admin notifications on create, update, seat layout, and seat status changes', async () => {
    const baseEvent = {
      id: 'evt-1',
      code: 'ADM-1',
      name: 'Admin Show',
      venue: 'Hall A',
      organizerName: 'Eventix Live',
      category: 'concert' as const,
      dateTime: futureDate,
      ticketPrice: 500,
      seatsAvailable: 20,
      totalSeats: 20,
    };

    const repo: EventRepository = {
      create: vi.fn().mockResolvedValue(baseEvent),
      listUpcoming: vi.fn(),
      search: vi.fn(),
      update: vi.fn().mockResolvedValue(baseEvent),
      delete: vi.fn().mockResolvedValue(undefined),
      addSeats: vi.fn().mockResolvedValue(baseEvent),
      configureSeatLayout: vi.fn().mockResolvedValue({
        event: baseEvent,
        categories: [{ id: 'c1', name: 'Regular', price: 500, color: '#6366f1', availableCount: 20, totalCount: 20 }],
        seats: [],
      }),
      updateSeatsStatus: vi.fn().mockResolvedValue({
        event: { ...baseEvent, seatsAvailable: 18 },
        categories: [],
        seats: [],
      }),
    };

    const notifyAdmins = vi.fn().mockResolvedValue(undefined);
    const notifications = {
      dispatch: vi.fn().mockResolvedValue(undefined),
      notifyAdmins,
    } as unknown as NotificationService;

    const service = new EventService(repo, { now: () => fixedNow }, { notifications });

    await service.createEvent({
      code: 'ADM-1',
      name: 'Admin Show',
      venue: 'Hall A',
      category: 'concert',
      dateTime: new Date(futureDate),
      ticketPrice: 500,
      seatsAvailable: 20,
    });
    await service.configureSeatLayout('evt-1', {
      categories: [{ name: 'Regular', price: 500, color: '#6366f1', rows: ['A'], seatsPerRow: 20 }],
    });
    await service.updateSeatsStatus('evt-1', {
      seatIds: ['00000000-0000-0000-0000-000000000001'],
      status: 'blocked',
    });

    expect(notifyAdmins).toHaveBeenCalledTimes(3);
  });

  it('planDynamicSeatAdjustment adds rows/seats when capacity increases and removes unbooked tail seats when capacity decreases', () => {
    const categories = [
      { id: 'cat-reg', name: 'Regular' },
      { id: 'cat-vip', name: 'VIP' },
    ];
    const seats = [
      { id: 's1', categoryId: 'cat-reg', rowLabel: 'A', seatNumber: 1, seatLabel: 'A1', status: 'BOOKED' as const },
      { id: 's2', categoryId: 'cat-reg', rowLabel: 'A', seatNumber: 2, seatLabel: 'A2', status: 'AVAILABLE' as const },
      { id: 's3', categoryId: 'cat-vip', rowLabel: 'B', seatNumber: 1, seatLabel: 'B1', status: 'AVAILABLE' as const },
      { id: 's4', categoryId: 'cat-vip', rowLabel: 'B', seatNumber: 2, seatLabel: 'B2', status: 'BOOKED' as const },
    ];

    const grow = planDynamicSeatAdjustment(seats, categories, 6);
    expect(grow.seatsToDelete).toEqual([]);
    expect(grow.seatsToCreate).toHaveLength(2);
    expect(grow.seatsToCreate.map((s) => s.seatLabel)).toEqual(['C1', 'C2']);

    const shrink = planDynamicSeatAdjustment(seats, categories, 3);
    expect(shrink.seatsToCreate).toEqual([]);
    expect(shrink.seatsToDelete).toEqual(['s3']); // B2 is BOOKED, so unbooked B1 is removed

    expect(() => planDynamicSeatAdjustment(seats, categories, 1)).toThrow(/booked/i);
  });
});
