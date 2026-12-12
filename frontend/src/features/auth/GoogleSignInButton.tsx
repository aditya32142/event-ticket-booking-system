import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getAuthProviderConfig, loginWithGoogle } from '../../api/authApi';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { useAuth } from './AuthContext';

interface GoogleCredentialResponse {
  credential?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (opts: {
            client_id: string;
            callback: (res: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: string;
              size?: string;
              text?: string;
              shape?: string;
              width?: number;
            },
          ) => void;
        };
      };
    };
  }
}

export function GoogleSignInButton({ mode = 'signin' }: { mode?: 'signin' | 'signup' }) {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const buttonRef = useRef<HTMLDivElement | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [showLoginCta, setShowLoginCta] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const configQuery = useQuery({
    queryKey: ['auth', 'config'],
    queryFn: getAuthProviderConfig,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  const clientId = configQuery.data?.googleClientId ?? (envClientId || null);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    const handleCredential = async (response: GoogleCredentialResponse) => {
      if (!response.credential) {
        setError('Google did not return a credential token.');
        return;
      }
      setError(null);
      setShowLoginCta(false);
      setSubmitting(true);
      try {
        const intent = mode === 'signup' ? 'signup' : 'login';
        const data = await loginWithGoogle(response.credential, intent);
        if (!cancelled) {
          setSession(data.token, data.user);
          void navigate('/');
        }
      } catch (err) {
        if (!cancelled) {
          if (err instanceof ApiError) {
            setError(err.message);
            setShowLoginCta(
              err.code === 'ACCOUNT_ALREADY_EXISTS' || err.code === 'EMAIL_ACCOUNT_EXISTS',
            );
          } else {
            setError('Unable to complete Google sign-in right now.');
          }
        }
      } finally {
        if (!cancelled) setSubmitting(false);
      }
    };

    const mountGisButton = () => {
      const gis = window.google?.accounts?.id;
      if (!gis || !buttonRef.current || cancelled) return;
      gis.initialize({
        client_id: clientId,
        callback: (res) => void handleCredential(res),
      });
      buttonRef.current.innerHTML = '';
      gis.renderButton(buttonRef.current, {
        theme: 'outline',
        size: 'large',
        text: mode === 'signup' ? 'signup_with' : 'continue_with',
        shape: 'rectangular',
        width: 340,
      });
    };

    if (window.google?.accounts?.id) {
      mountGisButton();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-eventix-gis="true"]',
    );
    if (existingScript) {
      existingScript.addEventListener('load', mountGisButton);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', mountGisButton);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.eventixGis = 'true';
    script.addEventListener('load', mountGisButton);
    script.addEventListener('error', () => {
      if (!cancelled) setError('Could not load Google Sign-In script.');
    });
    document.head.appendChild(script);

    return () => {
      cancelled = true;
      script.removeEventListener('load', mountGisButton);
    };
  }, [clientId, mode, navigate, setSession]);

  return (
    <div className="mt-5">
      <div className="relative flex items-center justify-center my-4">
        <div className="border-t border-slate-200 w-full" />
        <span className="bg-white px-3 text-xs font-medium text-slate-400 uppercase tracking-wider shrink-0">
          Or
        </span>
        <div className="border-t border-slate-200 w-full" />
      </div>

      {error && (
        <div
          role="alert"
          className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 space-y-2.5"
        >
          <p>{error}</p>
          {showLoginCta && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => void navigate('/login')}
              className="px-3 py-1.5 text-xs"
            >
              Go to Login
            </Button>
          )}
        </div>
      )}

      {clientId ? (
        <div className="space-y-2">
          <div
            ref={buttonRef}
            aria-label="Continue with Google"
            className="flex justify-center min-h-[42px]"
          />
          {submitting && (
            <p className="text-center text-xs text-slate-500">Completing Google sign-in...</p>
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-400 cursor-not-allowed"
          >
            <svg className="h-4 w-4 shrink-0 opacity-60" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1H12v2.92h5.35c-.23 1.46-1.7 4.28-5.35 4.28-3.22 0-5.85-2.66-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.56-2.46C16.69 3.87 14.56 3 12 3 7.03 3 3 7.03 3 12s4.03 9 9 9c5.2 0 8.65-3.65 8.65-8.79 0-.59-.06-1.05-.15-1.11z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>
          {!configQuery.isLoading && (
            <p className="text-center text-[11px] text-slate-500">
              Google Sign-In is currently disabled on this deployment.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
