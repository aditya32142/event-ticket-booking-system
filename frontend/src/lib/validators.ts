export type FieldErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EVENT_CODE_RE = /^[A-Z0-9-]{3,20}$/;
const PRICE_RE = /^\d+(\.\d{1,2})?$/;
const textEncoder = new TextEncoder();

export function validateRegisterForm(input: {
  name: string;
  email: string;
  password: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedName = input.name.trim();
  const trimmedEmail = input.email.trim();

  if (trimmedName.length < 1 || trimmedName.length > 100) {
    errors.name = 'Name must be between 1 and 100 characters';
  }
  if (!EMAIL_RE.test(trimmedEmail) || trimmedEmail.length > 255) {
    errors.email = 'Enter a valid email address';
  }
  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (textEncoder.encode(input.password).length > 72) {
    errors.password = 'Password must be at most 72 bytes';
  }
  return errors;
}

export function validateLoginForm(input: { email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {};
  if (!EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Enter a valid email address';
  }
  if (!input.password) {
    errors.password = 'Password is required';
  }
  return errors;
}

export function validatePasswordResetRequest(email: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmed = email.trim();
  if (!EMAIL_RE.test(trimmed) || trimmed.length > 255) {
    errors.email = 'Enter a valid email address';
  }
  return errors;
}

export function validateNewPasswordForm(input: {
  password: string;
  confirmPassword: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (textEncoder.encode(input.password).length > 72) {
    errors.password = 'Password must be at most 72 bytes';
  }
  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Passwords do not match';
  }
  return errors;
}

export function validateEventForm(
  input: {
    code: string;
    name: string;
    venue: string;
    category: string;
    dateTimeLocal: string;
    ticketPrice: string;
    seatsAvailable?: string;
  },
  requireSeats: boolean,
): FieldErrors {
  const errors: FieldErrors = {};
  const normalizedCode = input.code.trim().toUpperCase();

  if (!EVENT_CODE_RE.test(normalizedCode)) {
    errors.code = 'Code must be 3–20 characters (letters, digits, hyphens)';
  }
  if (input.name.trim().length < 1 || input.name.trim().length > 150) {
    errors.name = 'Name must be 1–150 characters';
  }
  if (input.venue.trim().length < 1 || input.venue.trim().length > 150) {
    errors.venue = 'Venue must be 1–150 characters';
  }
  if (!['concert', 'conference', 'sports', 'theatre'].includes(input.category)) {
    errors.category = 'Select a valid category';
  }
  const parsedDate = input.dateTimeLocal ? new Date(input.dateTimeLocal) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    errors.dateTimeLocal = 'Enter a valid date and time';
  } else if (parsedDate.getTime() <= Date.now()) {
    errors.dateTimeLocal = 'Event date and time must be in the future';
  }
  const priceTrimmed = input.ticketPrice.trim();
  if (!PRICE_RE.test(priceTrimmed) || Number(priceTrimmed) > 99_999_999.99) {
    errors.ticketPrice = 'Enter a valid non-negative price (max 2 decimals)';
  }

  if (requireSeats) {
    const seatsNum = Number(input.seatsAvailable ?? '');
    if (
      input.seatsAvailable === undefined ||
      input.seatsAvailable.trim() === '' ||
      !Number.isInteger(seatsNum) ||
      seatsNum < 0 ||
      seatsNum > 1_000_000
    ) {
      errors.seatsAvailable = 'Seats must be a whole number from 0 to 1,000,000';
    }
  }
  return errors;
}

export function validateAddSeats(value: string): string | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return 'Enter a whole number of at least 1';
  }
  const num = Number(trimmed);
  if (!Number.isInteger(num) || num < 1 || num > 1_000_000) {
    return 'Seats must be between 1 and 1,000,000';
  }
  return null;
}
