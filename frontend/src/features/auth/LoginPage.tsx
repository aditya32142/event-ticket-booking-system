import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser } from '../../api/authApi';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { validateLoginForm, type FieldErrors } from '../../lib/validators';
import { useAuth } from './AuthContext';
import { AuthShell } from './AuthShell';
import { DemoLoginButtons } from './DemoLoginButtons';
import { GoogleSignInButton } from './GoogleSignInButton';

export function LoginPage() {
  const { setSession, sessionExpired, clearSessionExpired } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearSessionExpired();
    setFormError(null);

    const errors = validateLoginForm({ email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const data = await loginUser({ email: email.trim(), password });
      setSession(data.token, data.user);
      void navigate('/');
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="mb-6">
        <span className="inline-flex rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-violet-700 mb-3">
          Welcome Back
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900">Sign in to Eventix</h1>
        <p className="mt-1 text-sm text-slate-600">
          Access your live events, passes, and bookings portal.
        </p>
      </div>

      {sessionExpired && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          Your session expired. Please sign in again.
        </div>
      )}

      {formError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {formError}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-4">
        <DemoLoginButtons onError={setFormError} />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          placeholder="asha@example.com"
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          placeholder="••••••••"
        />
        <div className="flex justify-end -mt-1">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-violet-700 hover:text-violet-800"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" fullWidth disabled={submitting} className="mt-1">
          {submitting ? 'Signing in...' : 'Sign In'}
        </Button>
      </form>

      <GoogleSignInButton mode="signin" />

      <p className="mt-6 text-center text-sm text-slate-600">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-semibold text-violet-700 hover:text-violet-800">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
