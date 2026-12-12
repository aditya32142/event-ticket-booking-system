import type { Event } from '../../generated/prisma/client.js';
import type { EventCategoryDto, EventDTO, SeatTierSummaryDTO } from './eventService.js';

/**
 * Normalizes a category slug to lowercase.
 */
export function toCategoryEnum(category: EventCategoryDto): string {
  return category.trim().toLowerCase();
}

/**
 * Maps a persisted Event record into an EventDTO with numeric ticketPrice and UTC ISO dateTime.
 */
export function toEventDto(
  event: Event,
  seatTiers: SeatTierSummaryDTO[] = [],
): EventDTO {
  const basePrice = Number(event.ticketPrice.toString());
  const availablePrices = seatTiers
    .filter((t) => t.availableCount > 0)
    .map((t) => t.price);
  const allTierPrices = seatTiers.map((t) => t.price);
  const startingPrice =
    availablePrices.length > 0
      ? Math.min(...availablePrices)
      : allTierPrices.length > 0
        ? Math.min(...allTierPrices)
        : basePrice;

  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    organizerName: event.organizerName,
    category: event.category.toLowerCase(),
    dateTime: event.dateTime.toISOString(),
    ticketPrice: basePrice,
    startingPrice,
    seatsAvailable: event.seatsAvailable,
    totalSeats: event.totalSeats,
    hasAssignedSeating: event.hasAssignedSeating,
    imageUrl: event.imageUrl ?? null,
    seatTiers,
  };
}
