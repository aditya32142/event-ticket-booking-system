/**
 * Returns true when an event has already started (dateTime <= now).
 */
export function hasEventStarted(eventDateTime: Date, now: Date): boolean {
  return eventDateTime.getTime() <= now.getTime();
}

/**
 * Determines whether a booking can still be cancelled under BR-05 and BR-07.
 */
export function canCancelBooking(
  status: 'confirmed' | 'cancelled',
  eventDateTime: Date,
  now: Date,
): boolean {
  return status === 'confirmed' && !hasEventStarted(eventDateTime, now);
}
