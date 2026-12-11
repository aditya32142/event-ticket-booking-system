export type BookabilityState = 'available' | 'sold-out' | 'started';

/**
 * Determines bookability state matching server precedence: started first, then sold-out.
 * Stub throws until GREEN implementation.
 */
export function getBookability(_event: { dateTime: string; seatsAvailable: number }, _now: Date): BookabilityState {
  throw new Error('getBookability not implemented');
}
