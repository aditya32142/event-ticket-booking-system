export type BookabilityState = 'available' | 'sold-out' | 'started';

/**
 * Computes event bookability using the exact same precedence as the backend:
 * started (dateTime <= now) overrides sold-out (seatsAvailable === 0).
 */
export function getBookability(
  event: { dateTime: string; seatsAvailable: number },
  now: Date,
): BookabilityState {
  if (new Date(event.dateTime).getTime() <= now.getTime()) {
    return 'started';
  }
  if (event.seatsAvailable <= 0) {
    return 'sold-out';
  }
  return 'available';
}
