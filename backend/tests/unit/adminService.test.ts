import { describe, expect, it, vi } from 'vitest';
import { AdminService } from '../../src/modules/admin/adminService.js';

describe('AdminService Unit Tests', () => {
  it('returns accurate administrative metrics, bookings, and customer summaries', async () => {
    const repo = {
      getOverviewMetrics: vi.fn().mockResolvedValue({
        totalEvents: 6,
        upcomingEvents: 5,
        totalBookings: 8,
        confirmedBookings: 5,
        cancelledBookings: 3,
        registeredCustomers: 5,
        revenue: 7495.5,
      }),
      listAllBookings: vi.fn().mockResolvedValue([
        {
          id: 'bkg-1',
          ticketCode: 'ETX-112233',
          tickets: 2,
          totalPrice: 2998,
          status: 'confirmed' as const,
          bookedAt: '2026-12-12T10:00:00.000Z',
          checkedInAt: null,
          customer: { id: 'u-1', name: 'Asha', email: 'asha@example.com', username: null },
          event: { id: 'e-1', code: 'CON-ROCK26', name: 'Midnight Symphony', venue: 'Arena', dateTime: '2026-12-25T18:00:00.000Z' },
          items: [],
        },
      ]),
      listCustomers: vi.fn().mockResolvedValue([
        {
          id: 'u-1',
          name: 'Asha',
          email: 'asha@example.com',
          username: null,
          createdAt: '2026-12-11T10:00:00.000Z',
          totalBookings: 2,
          confirmedBookings: 1,
          totalSpent: 2998,
        },
      ]),
    };

    const service = new AdminService(repo);
    const overview = await service.getOverview(new Date('2026-12-12T10:00:00.000Z'));
    expect(overview.metrics.revenue).toBe(7495.5);
    expect(overview.metrics.registeredCustomers).toBe(5);
    expect(overview.recentBookings).toHaveLength(1);

    await expect(service.listBookings()).resolves.toHaveLength(1);
    await expect(service.listCustomers()).resolves.toHaveLength(1);
  });
});
