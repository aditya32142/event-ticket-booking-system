import type { Request, Response } from 'express';
import type { PrismaCategoryRepository } from './categoryRepository.js';
import type {
  CreateCategoryInput,
  ToggleCategoryStatusInput,
  UpdateCategoryInput,
} from './categorySchemas.js';

export class CategoryController {
  constructor(private readonly repo: PrismaCategoryRepository) {}

  listPublic = async (_req: Request, res: Response): Promise<void> => {
    const categories = await this.repo.listActive();
    res.status(200).json({ data: categories });
  };

  listAdmin = async (_req: Request, res: Response): Promise<void> => {
    const categories = await this.repo.listAll();
    res.status(200).json({ data: categories });
  };

  create = async (_req: Request, res: Response): Promise<void> => {
    const input = res.locals.body as CreateCategoryInput;
    const created = await this.repo.create(input);
    res.status(201).json({ data: created });
  };

  update = async (_req: Request, res: Response): Promise<void> => {
    const { id } = res.locals.params as { id: string };
    const input = res.locals.body as UpdateCategoryInput;
    const updated = await this.repo.update(id, input);
    res.status(200).json({ data: updated });
  };

  setActive = async (_req: Request, res: Response): Promise<void> => {
    const { id } = res.locals.params as { id: string };
    const { isActive } = res.locals.body as ToggleCategoryStatusInput;
    const updated = await this.repo.setActive(id, isActive);
    res.status(200).json({ data: updated });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { id } = res.locals.params as { id: string };
    const reassignTo =
      typeof req.query.reassignTo === 'string' && req.query.reassignTo.trim().length > 0
        ? req.query.reassignTo.trim().toLowerCase()
        : undefined;
    await this.repo.delete(id, reassignTo);
    res.status(204).send();
  };
}
