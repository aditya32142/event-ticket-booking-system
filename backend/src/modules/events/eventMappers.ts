import type { Event, EventCategory } from '../../generated/prisma/client.js';
import type { EventCategoryDto, EventDTO, SeatTierSummaryDTO } from './eventService.js';

const CATEGORY_TO_ENUM: Record<EventCategoryDto, EventCategory> = {
  concert: 'CONCERT',
  conference: 'CONFERENCE',
  sports: 'SPORTS',
  theatre: 'THEATRE',
};

const ENUM_TO_CATEGORY: Record<EventCategory, EventCategoryDto> = {
  CONCERT: 'concert',
  CONFERENCE: 'conference',
  SPORTS: 'sports',
  THEATRE: 'theatre',
};

/**
 * Converts a lowercase API category into the uppercase Prisma EventCategory enum.
 */
export function toCategoryEnum(category: EventCategoryDto): EventCategory {
  return CATEGORY_TO_ENUM[category];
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
    category: ENUM_TO_CATEGORY[event.category],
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
