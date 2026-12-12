import type { Request, Response } from 'express';
import type { AuthenticatedUser } from '../../middleware/auth.js';
import type {
  DemoLoginInput,
  ForgotPasswordInput,
  GoogleLoginInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
} from './authSchemas.js';
import type { AuthService } from './authService.js';

/**
 * HTTP controller for authentication and password recovery endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  config = (_req: Request, res: Response): void => {
    res.status(200).json({ data: this.authService.getProviderConfig() });
  };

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

  google = async (_req: Request, res: Response): Promise<void> => {
    const input = res.locals.body as GoogleLoginInput;
    const result = await this.authService.loginWithGoogle(input.credential, input.intent);
    res.status(200).json({ data: result });
  };

  forgotPassword = async (_req: Request, res: Response): Promise<void> => {
    const input = res.locals.body as ForgotPasswordInput;
    const result = await this.authService.requestPasswordReset(input.email);
    res.status(200).json({ data: result });
  };

  resetPassword = async (_req: Request, res: Response): Promise<void> => {
    const input = res.locals.body as ResetPasswordInput;
    const result = await this.authService.resetPassword(input.token, input.password);
    res.status(200).json({ data: result });
  };

  me = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const profile = await this.authService.getMe(user.id);
    res.status(200).json({ data: { user: profile } });
  };

  updateProfile = async (_req: Request, res: Response): Promise<void> => {
    const user = res.locals.user as AuthenticatedUser;
    const input = res.locals.body as UpdateProfileInput;
    const updated = await this.authService.updateProfile(user.id, input);
    res.status(200).json({ data: { user: updated } });
  };

  demo = async (_req: Request, res: Response): Promise<void> => {
    const input = res.locals.body as DemoLoginInput;
    const result = await this.authService.loginAsDemo(input.role);
    res.status(200).json({ data: result });
  };
}
