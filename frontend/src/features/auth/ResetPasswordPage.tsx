import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPasswordWithToken } from '../../api/authApi';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { validateNewPasswordForm, type FieldErrors } from '../../lib/validators';
import { AuthShell } from './AuthShell';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!token) {
      setFormError('Password reset token is missing from the link.');
      return;
    }

    const errors = validateNewPasswordForm({ password, confirmPassword });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await resetPasswordWithToken(token, password);
      setCompleted(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
      } else {
        setFormError('Unable to reset password right now. Request a new link and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="mb-6">
        <span className="inline-flex rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-violet-700 mb-3">
          Create New Password
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900">Reset your password</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose a strong password of at least 8 characters to regain access to your account.
        </p>
      </div>

      {!token && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900 space-y-2"
        >
          <p>This reset link is missing a valid security token.</p>
          <Link to="/forgot-password" className="inline-block font-bold text-violet-700">
            Request a new reset link →
          </Link>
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

      {completed ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-sm text-emerald-900 space-y-3"
        >
          <p className="font-semibold">
            Your password has been updated. You can now sign in with your new password.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white"
          >
            Sign in now
          </Link>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-4">
          <Input
            label="New Password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            placeholder="At least 8 characters"
          />
          <Input
            label="Confirm New Password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={fieldErrors.confirmPassword}
            placeholder="Re-enter your new password"
          />
          <Button type="submit" fullWidth disabled={submitting || !token} className="mt-1">
            {submitting ? 'Updating password...' : 'Update password'}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
