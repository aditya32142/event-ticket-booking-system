import nodemailer from 'nodemailer';
import type { Env } from '../config/env.js';
import { AppError } from '../domain/errors.js';

export interface EmailService {
  isConfigured(): boolean;
  sendPasswordResetEmail(input: { to: string; name: string; resetUrl: string }): Promise<void>;
}

/**
 * SMTP-backed transactional email service for password recovery.
 * Fails loudly with 503 in production when SMTP credentials are absent.
 */
export function createEmailService(env: Env): EmailService {
  const configured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
  const fromAddress = env.EMAIL_FROM ?? env.SMTP_USER ?? 'no-reply@eventix.app';

  const transporter = configured
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      })
    : null;

  return {
    isConfigured() {
      return configured;
    },
    async sendPasswordResetEmail({ to, name, resetUrl }) {
      if (!transporter) {
        if (env.NODE_ENV === 'production') {
          throw new AppError(
            503,
            'EMAIL_SERVICE_UNAVAILABLE',
            'Email delivery is not configured on the server',
          );
        }
        return;
      }

      await transporter.sendMail({
        from: `Eventix <${fromAddress}>`,
        to,
        subject: 'Reset your Eventix password',
        text: `Hi ${name},\n\nWe received a request to reset your Eventix password. Open the link below within 30 minutes to set a new password:\n\n${resetUrl}\n\nIf you did not request this change, you can safely ignore this email.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #1e293b;">
            <h2 style="color: #5b21b6; margin-bottom: 12px;">Reset your Eventix password</h2>
            <p>Hi ${name},</p>
            <p>We received a request to reset your Eventix password. Click the button below within 30 minutes to set a new password:</p>
            <p style="margin: 24px 0;">
              <a href="${resetUrl}" style="background: #6d28d9; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: bold; display: inline-block;">
                Reset Password
              </a>
            </p>
            <p style="font-size: 13px; color: #64748b;">Or copy this link: ${resetUrl}</p>
            <p style="font-size: 13px; color: #64748b;">If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
      });
    },
  };
}
