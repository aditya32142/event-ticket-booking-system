import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { createPrismaConnection } from '../src/db/prisma.js';

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL or DIRECT_URL is required to run seed');
  }

  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@eventbooking.local').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'AdminPassword123!';
  const adminName = process.env.ADMIN_NAME ?? 'Root Admin';

  const db = createPrismaConnection(databaseUrl);

  try {
    const adminHash = await bcrypt.hash(adminPassword, 10);
    await db.prisma.user.upsert({
      where: { email: adminEmail },
      update: { name: adminName, role: 'ADMIN' },
      create: {
        name: adminName,
        email: adminEmail,
        passwordHash: adminHash,
        role: 'ADMIN',
      },
    });

    const userHash = await bcrypt.hash('UserPassword123!', 10);
    const asha = await db.prisma.user.upsert({
      where: { email: 'asha@example.com' },
      update: {},
      create: {
        name: 'Asha',
        email: 'asha@example.com',
        passwordHash: userHash,
        role: 'USER',
      },
    });

    const ben = await db.prisma.user.upsert({
      where: { email: 'ben@example.com' },
      update: {},
      create: {
        name: 'Ben',
        email: 'ben@example.com',
        passwordHash: userHash,
        role: 'USER',
      },
    });

    const now = new Date();
    const seedEvents = [
      {
        code: 'CON-ROCK26',
        name: 'Midnight Symphony & Indie Rock Live',
        venue: 'JLN Outdoor Arena, New Delhi',
        category: 'CONCERT' as const,
        dateTime: addDays(now, 7),
        ticketPrice: '1499.00',
        seatsAvailable: 42,
        totalSeats: 45,
      },
      {
        code: 'TECH-SUM26',
        name: 'Cloud & Distributed Systems Summit',
        venue: 'BIEC Convention Centre, Bengaluru',
        category: 'CONFERENCE' as const,
        dateTime: addDays(now, 14),
        ticketPrice: '2999.00',
        seatsAvailable: 4,
        totalSeats: 50,
      },
      {
        code: 'SPT-FINALS',
        name: 'Premier T20 Floodlight Clash',
        venue: 'M. Chinnaswamy Stadium, Bengaluru',
        category: 'SPORTS' as const,
        dateTime: addDays(now, 10),
        ticketPrice: '850.00',
        seatsAvailable: 0,
        totalSeats: 100,
      },
      {
        code: 'THT-DRAMA1',
        name: 'The Glass Stage — Contemporary Theatre',
        venue: 'Prithvi Theatre, Mumbai',
        category: 'THEATRE' as const,
        dateTime: addDays(now, 21),
        ticketPrice: '600.00',
        seatsAvailable: 18,
        totalSeats: 20,
      },
      {
        code: 'FREE-MEET1',
        name: 'Open Source Craftsmanship Meetup',
        venue: 'Community Hub, Pune',
        category: 'CONFERENCE' as const,
        dateTime: addDays(now, 5),
        ticketPrice: '0.00',
        seatsAvailable: 30,
        totalSeats: 30,
      },
      {
        code: 'PAST-SHOW1',
        name: 'Winter Jazz Retrospective (Started)',
        venue: 'Blue Note Pavilion, Chennai',
        category: 'CONCERT' as const,
        dateTime: addDays(now, -2),
        ticketPrice: '999.00',
        seatsAvailable: 12,
        totalSeats: 20,
      },
    ];

    for (const evt of seedEvents) {
      await db.prisma.event.upsert({
        where: { code: evt.code },
        update: {},
        create: evt,
      });
    }

    const existingBookings = await db.prisma.booking.count();
    if (existingBookings === 0) {
      const rock = await db.prisma.event.findUniqueOrThrow({ where: { code: 'CON-ROCK26' } });
      const theatre = await db.prisma.event.findUniqueOrThrow({ where: { code: 'THT-DRAMA1' } });
      const past = await db.prisma.event.findUniqueOrThrow({ where: { code: 'PAST-SHOW1' } });

      await db.prisma.booking.createMany({
        data: [
          {
            userId: asha.id,
            eventId: rock.id,
            tickets: 3,
            unitPrice: '1499.00',
            totalPrice: '4497.00',
            status: 'CONFIRMED',
            bookedAt: addDays(now, -1),
          },
          {
            userId: asha.id,
            eventId: theatre.id,
            tickets: 2,
            unitPrice: '600.00',
            totalPrice: '1200.00',
            status: 'CANCELLED',
            bookedAt: addDays(now, -2),
            cancelledAt: addDays(now, -1),
          },
          {
            userId: ben.id,
            eventId: past.id,
            tickets: 2,
            unitPrice: '999.00',
            totalPrice: '1998.00',
            status: 'CONFIRMED',
            bookedAt: addDays(now, -4),
          },
        ],
      });
    }

    console.log('Seed completed cleanly.');
  } finally {
    await db.disconnect();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
