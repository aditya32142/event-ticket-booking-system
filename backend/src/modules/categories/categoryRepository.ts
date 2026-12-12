import { getPrismaErrorCode } from '../../db/prismaErrors.js';
import { ConflictError, NotFoundError, ValidationError } from '../../domain/errors.js';
import type { Category, PrismaClient } from '../../generated/prisma/client.js';
import { slugifyCategoryName, type CreateCategoryInput, type UpdateCategoryInput } from './categorySchemas.js';

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  eventCount: number;
  createdAt: string;
  updatedAt: string;
}

function toCategoryDto(row: Category & { _count?: { events: number } }): CategoryDTO {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    imageUrl: row.imageUrl,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    eventCount: row._count?.events ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export class PrismaCategoryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listActive(): Promise<CategoryDTO[]> {
    const rows = await this.prisma.category.findMany({
      where: { isActive: true },
      include: { _count: { select: { events: true } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map(toCategoryDto);
  }

  async listAll(): Promise<CategoryDTO[]> {
    const rows = await this.prisma.category.findMany({
      include: { _count: { select: { events: true } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return rows.map(toCategoryDto);
  }

  async create(input: CreateCategoryInput): Promise<CategoryDTO> {
    const slug = input.slug || slugifyCategoryName(input.name);
    if (slug.length < 2) {
      throw new ValidationError('Category slug must be at least 2 characters', [
        { field: 'slug', message: 'Invalid category slug' },
      ]);
    }
    try {
      const created = await this.prisma.category.create({
        data: {
          name: input.name,
          slug,
          description: input.description ?? null,
          imageUrl: input.imageUrl ?? null,
          isActive: input.isActive ?? true,
          sortOrder: input.sortOrder ?? 10,
        },
        include: { _count: { select: { events: true } } },
      });
      return toCategoryDto(created);
    } catch (err) {
      if (getPrismaErrorCode(err) === 'P2002') {
        throw new ConflictError('CATEGORY_SLUG_TAKEN', `Category slug '${slug}' already exists`);
      }
      throw err;
    }
  }

  async update(id: string, input: UpdateCategoryInput): Promise<CategoryDTO> {
    try {
      const existing = await this.prisma.category.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundError('CATEGORY_NOT_FOUND', 'Category not found');
      }
      const nextSlug = input.slug || existing.slug;
      const updated = await this.prisma.category.update({
        where: { id },
        data: {
          name: input.name,
          slug: nextSlug,
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        },
        include: { _count: { select: { events: true } } },
      });
      return toCategoryDto(updated);
    } catch (err) {
      const code = getPrismaErrorCode(err);
      if (code === 'P2025') {
        throw new NotFoundError('CATEGORY_NOT_FOUND', 'Category not found');
      }
      if (code === 'P2002') {
        throw new ConflictError('CATEGORY_SLUG_TAKEN', 'Category slug already exists');
      }
      throw err;
    }
  }

  async setActive(id: string, isActive: boolean): Promise<CategoryDTO> {
    try {
      const updated = await this.prisma.category.update({
        where: { id },
        data: { isActive },
        include: { _count: { select: { events: true } } },
      });
      return toCategoryDto(updated);
    } catch (err) {
      if (getPrismaErrorCode(err) === 'P2025') {
        throw new NotFoundError('CATEGORY_NOT_FOUND', 'Category not found');
      }
      throw err;
    }
  }

  async delete(id: string, reassignToSlug?: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.category.findUnique({
        where: { id },
        include: { _count: { select: { events: true } } },
      });
      if (!existing) {
        throw new NotFoundError('CATEGORY_NOT_FOUND', 'Category not found');
      }

      if (existing._count.events > 0) {
        if (!reassignToSlug) {
          throw new ConflictError(
            'CATEGORY_HAS_EVENTS',
            `Cannot delete '${existing.name}' because ${existing._count.events} event(s) use it. Deactivate it or reassign events to another category.`,
          );
        }
        const target = await tx.category.findUnique({
          where: { slug: reassignToSlug.trim().toLowerCase() },
        });
        if (!target || target.id === existing.id) {
          throw new ValidationError('Invalid target category for reassignment', [
            { field: 'reassignTo', message: 'Target category not found' },
          ]);
        }
        await tx.event.updateMany({
          where: { category: existing.slug },
          data: { category: target.slug },
        });
      }

      await tx.category.delete({ where: { id } });
    });
  }
}
