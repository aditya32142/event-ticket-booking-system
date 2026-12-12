import { randomUUID } from 'node:crypto';
import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pino from 'pino';
import { pinoHttp } from 'pino-http';
import type { Clock } from './domain/clock.js';
import { systemClock } from './domain/clock.js';
import type { Env } from './config/env.js';
import type { PrismaClient } from './generated/prisma/client.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAuthenticateMiddleware } from './middleware/auth.js';
import { AuthController } from './modules/auth/authController.js';
import { AdminController } from './modules/admin/adminController.js';
import { createAdminRouter } from './modules/admin/adminRouter.js';
import { AdminService } from './modules/admin/adminService.js';
import { PrismaAdminRepository } from './modules/admin/adminRepository.js';
import { createAuthRouter } from './modules/auth/authRouter.js';
import { AuthService } from './modules/auth/authService.js';
import { PrismaUserRepository } from './modules/auth/userRepository.js';
import { createBookingsRouter } from './modules/bookings/bookingsRouter.js';
import { BookingController } from './modules/bookings/bookingController.js';
import {
  PrismaBookingQueryRepository,
  PrismaTransactionRunner,
} from './modules/bookings/bookingRepository.js';
import { BookingService } from './modules/bookings/bookingService.js';
import { CategoryController } from './modules/categories/categoryController.js';
import { PrismaCategoryRepository } from './modules/categories/categoryRepository.js';
import { createCategoriesRouter } from './modules/categories/categoriesRouter.js';
import { EventController } from './modules/events/eventController.js';
import { PrismaEventRepository } from './modules/events/eventRepository.js';
import { EventService } from './modules/events/eventService.js';
import { createEventsRouter } from './modules/events/eventsRouter.js';
import { FollowController } from './modules/follows/followController.js';
import { PrismaFollowRepository } from './modules/follows/followRepository.js';
import { FollowService } from './modules/follows/followService.js';
import { createFollowsRouter } from './modules/follows/followsRouter.js';
import { NotificationController } from './modules/notifications/notificationController.js';
import { PrismaNotificationRepository } from './modules/notifications/notificationRepository.js';
import { NotificationService } from './modules/notifications/notificationService.js';
import { createNotificationsRouter } from './modules/notifications/notificationsRouter.js';
import { CloudinaryService } from './services/cloudinaryService.js';
import { createEmailService, type EmailService } from './services/emailService.js';
import {
  createGoogleTokenVerifier,
  type GoogleTokenVerifier,
} from './services/googleAuthService.js';
import { createTokenService } from './services/tokenService.js';

export interface AppDependencies {
  env: Env;
  prisma?: PrismaClient;
  clock?: Clock;
  checkReadiness?: () => Promise<boolean>;
  bookingServiceOverride?: BookingService;
  googleVerifierOverride?: GoogleTokenVerifier;
  emailServiceOverride?: EmailService;
}

/**
 * Builds the Express application with global middleware, routes, and central error handling.
 */
export function createApp(deps: AppDependencies): Express {
  const { env, checkReadiness } = deps;
  const clock = deps.clock ?? systemClock;

  const app = express();

  const logger = pino({
    level: env.LOG_LEVEL,
    redact: ['req.headers.authorization'],
  });

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => {
        const headerId = req.headers['x-request-id'];
        return typeof headerId === 'string' && headerId.length > 0 ? headerId : randomUUID();
      },
    }),
  );

  app.use(helmet());

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS'));
      },
      credentials: false,
    }),
  );

  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ data: { status: 'ok' } });
  });

  app.get('/api/health/ready', async (_req, res) => {
    const isReady = checkReadiness ? await checkReadiness() : true;
    if (!isReady) {
      res.status(503).json({
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Database connection is not ready',
        },
      });
      return;
    }
    res.status(200).json({ data: { status: 'ready' } });
  });

  if (deps.prisma) {
    const tokenService = createTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);
    const authenticate = createAuthenticateMiddleware(tokenService);

    const googleVerifier =
      deps.googleVerifierOverride ?? createGoogleTokenVerifier(env.GOOGLE_CLIENT_ID);
    const emailService = deps.emailServiceOverride ?? createEmailService(env);

    const userRepo = new PrismaUserRepository(deps.prisma);
    const authService = new AuthService(userRepo, tokenService, {
      clock,
      googleVerifier,
      emailService,
      googleClientId: env.GOOGLE_CLIENT_ID,
      frontendUrl: env.FRONTEND_URL,
    });
    const authController = new AuthController(authService);

    const notificationRepo = new PrismaNotificationRepository(deps.prisma);
    const notificationService = new NotificationService(notificationRepo);
    const notificationController = new NotificationController(notificationService);

    const followRepo = new PrismaFollowRepository(deps.prisma);
    const followService = new FollowService(followRepo);
    const followController = new FollowController(followService);

    const adminRepo = new PrismaAdminRepository(deps.prisma);
    const adminService = new AdminService(adminRepo);
    const adminController = new AdminController(adminService, clock);

    const categoryRepo = new PrismaCategoryRepository(deps.prisma);
    const categoryController = new CategoryController(categoryRepo);

    const cloudinaryService = new CloudinaryService({
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      apiKey: env.CLOUDINARY_API_KEY,
      apiSecret: env.CLOUDINARY_API_SECRET,
    });
    const eventRepo = new PrismaEventRepository(deps.prisma);
    const eventService = new EventService(eventRepo, clock, {
      follows: followRepo,
      notifications: notificationService,
    });
    const eventController = new EventController(eventService, cloudinaryService);

    const txRunner = new PrismaTransactionRunner(deps.prisma);
    const bookingQueryRepo = new PrismaBookingQueryRepository(deps.prisma);
    const bookingService =
      deps.bookingServiceOverride ??
      new BookingService(txRunner, clock, bookingQueryRepo, notificationService, env.FRONTEND_URL);
    const bookingController = new BookingController(bookingService);

    app.use('/api/auth', createAuthRouter(authController, authenticate));
    app.use('/api/categories', createCategoriesRouter(authenticate, categoryController));
    app.use(
      '/api/events',
      createEventsRouter(authenticate, eventController, bookingController, followController),
    );
    app.use('/api/bookings', createBookingsRouter(authenticate, bookingController));
    app.use('/api/notifications', createNotificationsRouter(authenticate, notificationController));
    app.use('/api/follows', createFollowsRouter(authenticate, followController));
    app.use('/api/admin', createAdminRouter(authenticate, adminController));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
