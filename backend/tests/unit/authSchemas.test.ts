import { describe, expect, it } from 'vitest';
import { registerSchema } from '../../src/modules/auth/authSchemas.js';

describe('Auth validation schemas (AUTH-04 to AUTH-06)', () => {
  it('AUTH-04: rejects invalid email format and names email field', () => {
    const res = registerSchema.safeParse({
      name: 'Asha',
      email: 'not-an-email',
      password: 'Password123!',
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('email'))).toBe(true);
    }
  });

  it('AUTH-05: rejects 7-character password and names password field', () => {
    const res = registerSchema.safeParse({
      name: 'Asha',
      email: 'asha@example.com',
      password: '1234567',
    });

    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues.some((i) => i.path.includes('password'))).toBe(true);
    }
  });

  it('AUTH-06: rejects password over 72 UTF-8 bytes and names password field', () => {
    const resAscii = registerSchema.safeParse({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'a'.repeat(73),
    });

    expect(resAscii.success).toBe(false);
    if (!resAscii.success) {
      expect(resAscii.error.issues.some((i) => i.path.includes('password'))).toBe(true);
    }

    // 25 3-byte characters = 75 bytes (> 72 bcrypt byte limit despite length <= 72)
    const resUtf8 = registerSchema.safeParse({
      name: 'Asha',
      email: 'asha@example.com',
      password: '€'.repeat(25),
    });

    expect(resUtf8.success).toBe(false);
    if (!resUtf8.success) {
      expect(resUtf8.error.issues.some((i) => i.path.includes('password'))).toBe(true);
    }
  });
});
