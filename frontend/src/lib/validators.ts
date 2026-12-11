export type FieldErrors = Record<string, string>;

export function validateRegisterForm(_input: {
  name: string;
  email: string;
  password: string;
}): FieldErrors {
  throw new Error('validateRegisterForm not implemented');
}

export function validateEventForm(_input: {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTimeLocal: string;
  ticketPrice: string;
  seatsAvailable?: string;
}, _requireSeats: boolean): FieldErrors {
  throw new Error('validateEventForm not implemented');
}

export function validateAddSeats(_value: string): string | null {
  throw new Error('validateAddSeats not implemented');
}
