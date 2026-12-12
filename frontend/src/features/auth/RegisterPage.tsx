import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser, registerUser } from '../../api/authApi';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { validateRegisterForm, type FieldErrors } from '../../lib/validators';
import { useAuth } from './AuthContext';
import { AuthShell } from './AuthShell';
import { DemoLoginButtons } from './DemoLoginButtons';
import { GoogleSignInButton } from './GoogleSignInButton';

export function RegisterPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors = validateRegisterForm({ name, email, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const normalizedEmail = email.trim();
      await registerUser({ name: name.trim(), email: normalizedEmail, password });
      const loginData = await loginUser({ email: normalizedEmail, password });
      setSession(loginData.token, loginData.user);
      void navigate('/');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'EMAIL_TAKEN') {
          setFieldErrors((prev) => ({ ...prev, email: err.message }));
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Unable to create account right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="mb-6">
        <span className="inline-flex rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-violet-700 mb-3">
          Get Started
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Join Eventix to browse live events and reserve seats atomically.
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

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-4">
        <Input
          label="Full Name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldErrors.name}
          placeholder="Asha Verma"
        />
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
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          placeholder="At least 8 characters"
        />
        <Button type="submit" fullWidth disabled={submitting} className="mt-1">
          {submitting ? 'Creating account...' : 'Register'}
        </Button>
      </form>

      <GoogleSignInButton mode="signup" />

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-violet-700 hover:text-violet-800">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
