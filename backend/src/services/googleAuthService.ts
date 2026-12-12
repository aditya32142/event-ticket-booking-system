import { OAuth2Client } from 'google-auth-library';
import { AppError, UnauthenticatedError } from '../domain/errors.js';

export interface VerifiedGoogleIdentity {
  googleId: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

export interface GoogleTokenVerifier {
  isConfigured(): boolean;
  verifyIdToken(credential: string): Promise<VerifiedGoogleIdentity>;
}

/**
 * Verifies Google Identity Services ID tokens using google-auth-library.
 */
export function createGoogleTokenVerifier(clientId?: string): GoogleTokenVerifier {
  const oauthClient = clientId ? new OAuth2Client(clientId) : null;

  return {
    isConfigured() {
      return Boolean(clientId);
    },
    async verifyIdToken(credential: string): Promise<VerifiedGoogleIdentity> {
      if (!oauthClient || !clientId) {
        throw new AppError(
          503,
          'GOOGLE_AUTH_NOT_CONFIGURED',
          'Google sign-in is not configured on the server',
        );
      }

      let payload;
      try {
        const ticket = await oauthClient.verifyIdToken({
          idToken: credential,
          audience: clientId,
        });
        payload = ticket.getPayload();
      } catch {
        throw new UnauthenticatedError('INVALID_GOOGLE_TOKEN', 'Invalid or expired Google credential');
      }

      if (!payload?.sub || !payload.email || !payload.email_verified) {
        throw new UnauthenticatedError(
          'INVALID_GOOGLE_TOKEN',
          'Verified Google email is required to continue',
        );
      }

      return {
        googleId: payload.sub,
        email: payload.email.trim().toLowerCase(),
        name: (payload.name ?? payload.email.split('@')[0] ?? 'Eventix User').trim().slice(0, 100),
        emailVerified: Boolean(payload.email_verified),
      };
    },
  };
}
