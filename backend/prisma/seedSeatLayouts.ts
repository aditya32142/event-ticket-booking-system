import 'dotenv/config';
import { createPrismaConnection } from '../src/db/prisma.js';

interface TierSpec {
  name: string;
  price: string;
  color: string;
  rows: string[];
  seatsPerRow: number;
  status?: 'AVAILABLE' | 'BOOKED';
}

const EVENT_LAYOUTS: Record<string, TierSpec[]> = {
  'CON-ROCK26': [
    { name: 'Regular', price: '999.00', color: '#64748b', rows: ['A', 'B'], seatsPerRow: 6 },
    { name: 'Silver', price: '1499.00', color: '#6366f1', rows: ['C', 'D'], seatsPerRow: 6 },
    { name: 'Gold', price: '2499.00', color: '#d97706', rows: ['E'], seatsPerRow: 6 },
  ],
  'TECH-SUM26': [
    { name: 'Regular', price: '1999.00', color: '#64748b', rows: ['A'], seatsPerRow: 6 },
    { name: 'Silver', price: '2999.00', color: '#6366f1', rows: ['B'], seatsPerRow: 6 },
    { name: 'Gold', price: '4999.00', color: '#d97706', rows: ['C'], seatsPerRow: 6 },
  ],
  'THT-DRAMA1': [
    { name: 'Regular', price: '450.00', color: '#64748b', rows: ['A'], seatsPerRow: 6 },
    { name: 'Silver', price: '600.00', color: '#6366f1', rows: ['B'], seatsPerRow: 6 },
    { name: 'Gold', price: '950.00', color: '#d97706', rows: ['C'], seatsPerRow: 6 },
  ],
  'SPT-FINALS': [
    { name: 'Regular', price: '650.00', color: '#64748b', rows: ['A'], seatsPerRow: 5, status: 'BOOKED' },
    { name: 'Silver', price: '850.00', color: '#6366f1', rows: ['B'], seatsPerRow: 5, status: 'BOOKED' },
    { name: 'Gold', price: '1500.00', color: '#d97706', rows: ['C'], seatsPerRow: 5, status: 'BOOKED' },
  ],
};

async function main(): Promise<void> {
  const databaseUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL or DIRECT_URL is required');

  const db = createPrismaConnection(databaseUrl);
  try {
    for (const [code, tiers] of Object.entries(EVENT_LAYOUTS)) {
      const event = await db.prisma.event.findUnique({ where: { code } });
      if (!event || event.hasAssignedSeating) continue;

      await db.prisma.$transaction(async (tx) => {
        await tx.eventSeat.deleteMany({ where: { eventId: event.id } });
        await tx.eventSeatCategory.deleteMany({ where: { eventId: event.id } });

        let totalSeats = 0;
        let availableSeats = 0;
        let minPrice = Number.POSITIVE_INFINITY;

        for (let i = 0; i < tiers.length; i += 1) {
          const tier = tiers[i]!;
          minPrice = Math.min(minPrice, Number(tier.price));
          const cat = await tx.eventSeatCategory.create({
            data: {
              eventId: event.id,
              name: tier.name,
              price: tier.price,
              color: tier.color,
              sortOrder: i,
            },
          });

          const seatStatus = tier.status ?? 'AVAILABLE';
          const seatsData: Array<{
            eventId: string;
            categoryId: string;
            rowLabel: string;
            seatNumber: number;
            seatLabel: string;
            status: 'AVAILABLE' | 'BOOKED';
          }> = [];

          for (const row of tier.rows) {
            for (let num = 1; num <= tier.seatsPerRow; num += 1) {
              seatsData.push({
                eventId: event.id,
                categoryId: cat.id,
                rowLabel: row,
                seatNumber: num,
                seatLabel: `${row}${num}`,
                status: seatStatus,
              });
              totalSeats += 1;
              if (seatStatus === 'AVAILABLE') availableSeats += 1;
            }
          }

          await tx.eventSeat.createMany({ data: seatsData });
        }

        await tx.event.update({
          where: { id: event.id },
          data: {
            hasAssignedSeating: true,
            seatsAvailable: availableSeats,
            totalSeats,
            ticketPrice: Number.isFinite(minPrice) ? minPrice.toFixed(2) : event.ticketPrice,
          },
        });
      });

      console.log(`Configured 3-tier assigned seating for ${code}`);
    }
  } finally {
    await db.disconnect();
  }
}

void main();
