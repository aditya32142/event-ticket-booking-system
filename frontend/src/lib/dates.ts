const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZoneName: 'short',
});

/**
 * Formats a UTC ISO timestamp in the browser's local timezone with zone label (Q-18).
 */
export function formatLocalDateTime(isoString: string): string {
  return dateTimeFormatter.format(new Date(isoString));
}

/**
 * Converts a UTC ISO string into a `<input type="datetime-local">` value in local time.
 */
export function toDateTimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
