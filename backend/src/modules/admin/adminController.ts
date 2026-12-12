import type { Request, Response } from 'express';
import type { Clock } from '../../domain/clock.js';
import type { AdminService } from './adminService.js';

/**
 * HTTP controller for administrative dashboard, bookings, and customer endpoints.
 */
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly clock: Clock,
  ) {}

  overview = async (_req: Request, res: Response): Promise<void> => {
    const data = await this.adminService.getOverview(this.clock.now());
    res.status(200).json({ data });
  };

  bookings = async (_req: Request, res: Response): Promise<void> => {
    const data = await this.adminService.listBookings();
    res.status(200).json({ data });
  };

  customers = async (_req: Request, res: Response): Promise<void> => {
    const data = await this.adminService.listCustomers();
    res.status(200).json({ data });
  };
}
