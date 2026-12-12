import { describe, expect, it } from 'vitest';
import {
  createCategorySchema,
  slugifyCategoryName,
  toggleCategoryStatusSchema,
  updateCategorySchema,
} from '../../src/modules/categories/categorySchemas.js';

describe('Category schemas', () => {
  it('slugifies category names cleanly', () => {
    expect(slugifyCategoryName('Stand-up Comedy!')).toBe('stand-up-comedy');
    expect(slugifyCategoryName('  Comedy  ')).toBe('comedy');
  });

  it('validates create, update, and toggle schemas', () => {
    const created = createCategorySchema.parse({
      name: 'Comedy',
      description: 'Stand-up comedy, live comedy shows and entertainment.',
      imageUrl: '/images/categories/comedy.webp',
      isActive: true,
    });
    expect(created.name).toBe('Comedy');

    const updated = updateCategorySchema.parse({
      name: 'Comedy Nights',
      isActive: false,
    });
    expect(updated.isActive).toBe(false);

    expect(toggleCategoryStatusSchema.parse({ isActive: true }).isActive).toBe(true);
  });
});
