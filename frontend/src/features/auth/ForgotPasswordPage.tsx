import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '../../api/authApi';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { validatePasswordResetRequest, type FieldErrors } from '../../lib/validators';
import { AuthShell } from './AuthShell';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const errors = validatePasswordResetRequest(email);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const data = await requestPasswordReset(email.trim());
      setSuccessMessage(data.message);
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError('Unable to send password reset instructions right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="mb-6">
        <span className="inline-flex rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-violet-700 mb-3">
          Account Recovery
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900">Forgot your password?</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your email address and we&apos;ll send a secure time-limited link to reset your password.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {formError}
        </div>
      )}

      {successMessage ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-900 space-y-3"
        >
          <p className="font-semibold">{successMessage}</p>
          <Link
            to="/login"
            className="inline-block text-sm font-bold text-violet-700 hover:text-violet-800"
          >
            ← Back to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-4">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            placeholder="asha@example.com"
          />
          <Button type="submit" fullWidth disabled={submitting} className="mt-1">
            {submitting ? 'Sending link...' : 'Send reset link'}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-slate-600">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-violet-700 hover:text-violet-800">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
