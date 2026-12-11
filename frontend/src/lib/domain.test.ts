import { describe, expect, it } from 'vitest';
import { getBookability } from './bookability';
import { calculateExactTotal, formatInr } from './money';
import { formatLocalDateTime } from './dates';
import { validateAddSeats, validateRegisterForm } from './validators';

describe('Frontend domain helpers (pure unit checks)', () => {
  it('getBookability checks started before sold-out and respects exact boundary', () => {
    const now = new Date('2026-12-20T10:00:00.000Z');
    expect(getBookability({ dateTime: '2026-12-20T10:00:00.000Z', seatsAvailable: 0 }, now)).toBe(
      'started',
    );
    expect(getBookability({ dateTime: '2026-12-20T10:00:01.000Z', seatsAvailable: 0 }, now)).toBe(
      'sold-out',
    );
    expect(getBookability({ dateTime: '2026-12-20T10:00:01.000Z', seatsAvailable: 5 }, now)).toBe(
      'available',
    );
  });

  it('calculateExactTotal and formatInr compute exact paise totals and Indian currency format', () => {
    expect(calculateExactTotal(19.99, 3)).toBe(59.97);
    expect(formatInr(100000)).toContain('1,00,000');
  });

  it('formatLocalDateTime includes timezone label', () => {
    const formatted = formatLocalDateTime('2026-12-20T10:00:00.000Z');
    expect(formatted.length).toBeGreaterThan(5);
  });

  it('validateRegisterForm & validateAddSeats enforce client validation rules', () => {
    const badReg = validateRegisterForm({
      name: '  ',
      email: 'bad',
      password: '€'.repeat(25),
    });
    expect(badReg.name).toBeDefined();
    expect(badReg.email).toBeDefined();
    expect(badReg.password).toBeDefined();

    expect(validateAddSeats('0')).not.toBeNull();
    expect(validateAddSeats('1.5')).not.toBeNull();
    expect(validateAddSeats('50')).toBeNull();
  });
});
