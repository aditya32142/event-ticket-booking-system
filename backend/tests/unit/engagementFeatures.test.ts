import { describe, expect, it, vi } from 'vitest';
import { FollowService } from '../../src/modules/follows/followService.js';
import { NotificationService } from '../../src/modules/notifications/notificationService.js';
import { generateBookingPdfBuffer, parseTicketCodeFromScan } from '../../src/services/ticketPassService.js';

describe('Ticket Pass PDF & QR Helpers Unit Tests', () => {
  it('generates a valid PDF binary buffer embedding booking and QR ticket metadata', async () => {
    const pdf = await generateBookingPdfBuffer({
      ticketCode: 'ETX-AB12CD34EF',
      bookingId: 'b-1',
      tickets: 2,
      unitPrice: 499,
      totalPrice: 998,
      status: 'confirmed',
      bookedAt: '2026-12-12T10:00:00.000Z',
      attendeeName: 'Asha Sharma',
      attendeeEmail: 'asha@example.com',
      event: {
        code: 'EV-ROCK',
        name: 'Indie Rock Live',
        venue: 'City Arena',
        category: 'concert',
        dateTime: '2026-12-25T18:00:00.000Z',
        organizerName: 'Eventix Live',
      },
    });

    expect(pdf.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(1500);
  });

  it('extracts normalized ticketCode from raw code or QR JSON payload', () => {
    expect(parseTicketCodeFromScan(' etx-ab12cd34ef ')).toBe('ETX-AB12CD34EF');
    expect(
      parseTicketCodeFromScan(JSON.stringify({ ticketCode: 'ETX-9988776655', eventCode: 'EV-1' })),
    ).toBe('ETX-9988776655');
  });

  it('exercises NotificationService list, markRead authorization, markAllRead, and dispatch', async () => {
    const sampleRow = {
      id: 'notif-1',
      userId: 'user-1',
      type: 'BOOKING_CONFIRMED' as const,
      title: 'Confirmed',
      message: 'Pass confirmed',
      eventId: 'evt-1',
      bookingId: 'bkg-1',
      isRead: false,
      createdAt: new Date('2026-12-12T10:00:00.000Z'),
    };
    const repo = {
      listByUser: vi.fn().mockResolvedValue([sampleRow]),
      countUnreadByUser: vi.fn().mockResolvedValue(1),
      findById: vi.fn((id: string) => Promise.resolve(id === 'notif-1' ? sampleRow : null)),
      markRead: vi.fn().mockResolvedValue({ ...sampleRow, isRead: true }),
      markAllRead: vi.fn().mockResolvedValue(undefined),
      createMany: vi.fn().mockResolvedValue(undefined),
    };
    const service = new NotificationService(repo);

    const list = await service.listForUser('user-1');
    expect(list.unreadCount).toBe(1);
    expect(list.notifications[0]?.id).toBe('notif-1');

    await expect(service.markRead('user-1', 'missing')).rejects.toMatchObject({
      statusCode: 404,
      code: 'NOTIFICATION_NOT_FOUND',
    });
    await expect(service.markRead('other-user', 'notif-1')).rejects.toMatchObject({
      statusCode: 403,
    });
    const marked = await service.markRead('user-1', 'notif-1');
    expect(marked.isRead).toBe(true);

    await service.markAllRead('user-1');
    expect(repo.markAllRead).toHaveBeenCalledWith('user-1');

    await service.dispatch([
      {
        userId: 'user-1',
        type: 'EVENT_UPDATED',
        title: 'Updated',
        message: 'Venue changed',
      },
    ]);
    expect(repo.createMany).toHaveBeenCalledTimes(1);
  });

  it('exercises FollowService event/organizer follow and NotFound checks', async () => {
    const repo = {
      eventExists: vi.fn((id: string) => Promise.resolve(id === 'evt-1')),
      getFollowsForUser: vi.fn().mockResolvedValue({ eventIds: ['evt-1'], organizers: ['Eventix Live'] }),
      followEvent: vi.fn().mockResolvedValue(undefined),
      unfollowEvent: vi.fn().mockResolvedValue(undefined),
      followOrganizer: vi.fn().mockResolvedValue(undefined),
      unfollowOrganizer: vi.fn().mockResolvedValue(undefined),
      findNotificationRecipientsForEvent: vi.fn().mockResolvedValue(['user-1']),
    };
    const service = new FollowService(repo);

    await expect(service.getFollows('user-1')).resolves.toEqual({
      eventIds: ['evt-1'],
      organizers: ['Eventix Live'],
    });
    await expect(service.followEvent('user-1', 'missing')).rejects.toMatchObject({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
    });
    await expect(service.unfollowEvent('user-1', 'missing')).rejects.toMatchObject({
      statusCode: 404,
      code: 'EVENT_NOT_FOUND',
    });
    await service.followEvent('user-1', 'evt-1');
    await service.unfollowEvent('user-1', 'evt-1');
    await service.followOrganizer('user-1', ' Eventix Live ');
    expect(repo.followOrganizer).toHaveBeenCalledWith('user-1', 'Eventix Live');
    await service.unfollowOrganizer('user-1', ' Eventix Live ');
    expect(repo.unfollowOrganizer).toHaveBeenCalledWith('user-1', 'Eventix Live');
  });
});
