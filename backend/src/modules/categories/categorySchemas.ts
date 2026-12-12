import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugifyCategoryName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

const imageUrlSchema = z
  .string()
  .trim()
  .max(500_000, 'Category image URL or data is too large')
  .refine(
    (val) =>
      val.length === 0 ||
      val.startsWith('https://') ||
      val.startsWith('http://') ||
      val.startsWith('/') ||
      val.startsWith('data:image/'),
    'Category image must be a valid HTTP(S) URL or relative path',
  )
  .transform((val) => (val.length === 0 ? null : val))
  .nullable()
  .optional();

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(2, 'Category name must be 2–60 characters').max(60),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(2)
      .max(60)
      .regex(slugRegex, 'Slug may only contain lowercase letters, digits, and hyphens')
      .optional(),
    description: z
      .string()
      .trim()
      .max(300)
      .transform((v) => (v.length === 0 ? null : v))
      .nullable()
      .optional(),
    imageUrl: imageUrlSchema,
    isActive: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(2, 'Category name must be 2–60 characters').max(60),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(2)
      .max(60)
      .regex(slugRegex, 'Slug may only contain lowercase letters, digits, and hyphens')
      .optional(),
    description: z
      .string()
      .trim()
      .max(300)
      .transform((v) => (v.length === 0 ? null : v))
      .nullable()
      .optional(),
    imageUrl: imageUrlSchema,
    isActive: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
  })
  .strict();

export const toggleCategoryStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const categoryIdParamSchema = z.object({
  id: z.string().uuid('Category ID must be a valid UUID'),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ToggleCategoryStatusInput = z.infer<typeof toggleCategoryStatusSchema>;
