import { z } from 'zod';

const MAX_BCRYPT_BYTES = 72;

const emailSchema = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Email must be a valid email address')
  .max(255, 'Email must be at most 255 characters');

const passwordSchema = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .refine((val) => Buffer.byteLength(val, 'utf8') <= MAX_BCRYPT_BYTES, {
    message: 'Password must be at most 72 bytes',
  });

export const registerSchema = z
  .object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(1, 'Name must not be blank')
      .max(100, 'Name must be at most 100 characters'),
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
  })
  .strict();

export const googleLoginSchema = z
  .object({
    credential: z
      .string({ required_error: 'Google credential is required' })
      .trim()
      .min(1, 'Google credential is required'),
    intent: z.enum(['login', 'signup']).default('login'),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z
      .string({ required_error: 'Reset token is required' })
      .trim()
      .min(16, 'Reset token is invalid'),
    password: passwordSchema,
  })
  .strict();

const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,30}$/;
const AVATAR_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

export const updateProfileSchema = z
  .object({
    username: z
      .union([
        z.null(),
        z
          .string()
          .trim()
          .refine((v) => v === '' || USERNAME_RE.test(v), {
            message: 'Username must be 3–30 characters (letters, numbers, _, ., -)',
          }),
      ])
      .optional(),
    avatarUrl: z
      .union([
        z.null(),
        z
          .string()
          .trim()
          .max(400_000, 'Avatar image is too large (max ~300 KB)')
          .refine(
            (v) => v === '' || AVATAR_DATA_URL_RE.test(v) || /^https:\/\/.+/i.test(v),
            {
              message: 'Avatar must be a PNG, JPEG, WebP, or GIF image',
            },
          ),
      ])
      .optional(),
  })
  .strict();

export const demoLoginSchema = z
  .object({
    role: z.enum(['user', 'admin']),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type GoogleLoginInput = z.infer<typeof googleLoginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type DemoLoginInput = z.infer<typeof demoLoginSchema>;
