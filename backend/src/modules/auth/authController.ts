import type { Request, Response } from 'express';
import type { LoginInput, RegisterInput } from './authSchemas.js';
import type { AuthService } from './authService.js';

/**
 * HTTP controller for authentication endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (_req: Request, res: Response): Promise<void> => {
    const input = res.locals.body as RegisterInput;
    const user = await this.authService.register(input);
    res.status(201).json({ data: { user } });
  };

  login = async (_req: Request, res: Response): Promise<void> => {
    const input = res.locals.body as LoginInput;
    const result = await this.authService.login(input);
    res.status(200).json({ data: result });
  };
}
