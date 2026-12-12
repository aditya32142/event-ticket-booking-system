import type { PrismaClient } from '../../generated/prisma/client.js';
import type {
  AdminBookingRecordDTO,
  AdminCustomerRecordDTO,
  AdminOverviewMetricsDTO,
  AdminRepository,
} from './adminService.js';

/**
 * Prisma-backed repository for Admin Portal metrics, bookings, and customer oversight.
 */
export class PrismaAdminRepository implements AdminRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async getOverviewMetrics(now: Date): Promise<AdminOverviewMetricsDTO> {
    const [
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      registeredCustomers,
      revenueAgg,
    ] = await Promise.all([
      this.prisma.event.count(),
      this.prisma.event.count({ where: { dateTime: { gt: now } } }),
      this.prisma.booking.count(),
      this.prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      this.prisma.booking.count({ where: { status: 'CANCELLED' } }),
      this.prisma.user.count({ where: { role: 'USER' } }),
      this.prisma.booking.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { totalPrice: true },
      }),
    ]);

    const revenue = revenueAgg._sum.totalPrice
      ? Number(revenueAgg._sum.totalPrice.toString())
      : 0;

    return {
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      registeredCustomers,
      revenue,
    };
  }

  async listAllBookings(limit?: number): Promise<AdminBookingRecordDTO[]> {
    const rows = await this.prisma.booking.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, username: true } },
        event: { select: { id: true, code: true, name: true, venue: true, dateTime: true } },
        items: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
      ...(limit ? { take: limit } : {}),
    });

    return rows.map((row) => ({
      id: row.id,
      ticketCode: row.ticketCode,
      tickets: row.tickets,
      totalPrice: Number(row.totalPrice.toString()),
      status: row.status === 'CANCELLED' ? 'cancelled' : 'confirmed',
      bookedAt: row.bookedAt.toISOString(),
      checkedInAt: row.checkedInAt ? row.checkedInAt.toISOString() : null,
      customer: {
        id: row.user.id,
        name: row.user.name,
        email: row.user.email,
        username: row.user.username ?? null,
      },
      event: {
        id: row.event.id,
        code: row.event.code,
        name: row.event.name,
        venue: row.event.venue,
        dateTime: row.event.dateTime.toISOString(),
      },
      items: row.items.map((item) => ({
        id: item.id,
        seatLabel: item.seatLabel,
        categoryName: item.categoryName,
        unitPrice: Number(item.unitPrice.toString()),
        attendeeName: item.attendeeName,
        attendeeEmail: item.attendeeEmail,
        attendeePhone: item.attendeePhone,
      })),
    }));
  }

  async listCustomers(): Promise<AdminCustomerRecordDTO[]> {
    const users = await this.prisma.user.findMany({
      where: { role: 'USER' },
      include: {
        bookings: {
          select: { status: true, totalPrice: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return users.map((u) => {
      const confirmed = u.bookings.filter((b) => b.status === 'CONFIRMED');
      const totalCents = confirmed.reduce(
        (sum, b) => sum + Math.round(Number(b.totalPrice.toString()) * 100),
        0,
      );
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        username: u.username ?? null,
        createdAt: u.createdAt.toISOString(),
        totalBookings: u.bookings.length,
        confirmedBookings: confirmed.length,
        totalSpent: totalCents / 100,
      };
    });
  }
}
