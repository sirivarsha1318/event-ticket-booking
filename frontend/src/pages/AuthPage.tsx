import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../lib/api';
import { Glow } from '../components/Layout';
import { Logo } from '../components/Logo';
import { Button, Card, ErrorText, Field, Input } from '../components/ui';

/** Log in and Sign up share one layout; mode switches the fields and the call. */
export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/';
  if (user) return <Navigate to={redirectTo} replace />;

  const isSignup = mode === 'signup';

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isSignup) await register(name, email, password);
      else await login(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reach the server. Is the backend running?');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-panel p-4">
      <Glow fixed />
      <Card className="relative w-full max-w-md space-y-6 p-8">
        <Link to="/welcome" aria-label="Back to welcome">
          <Logo />
        </Link>
        <div>
          <h1 className="text-3xl font-semibold">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-1 text-sm text-dim">
            {isSignup ? 'Get tickets to concerts, comedy, sports and more.' : 'Log in to find your next live show.'}
          </p>
        </div>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {isSignup && (
            <Field label="Name">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" invalid={!!error} />
            </Field>
          )}
          <Field label="Email address">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" invalid={!!error} />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignup ? 'At least 8 characters' : 'Your password'}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              invalid={!!error}
            />
          </Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}
          </Button>
        </form>
        <p className="text-center text-sm text-dim">
          {isSignup ? 'Already have an account? ' : 'New to Queue? '}
          <Link to={isSignup ? '/login' : '/signup'} state={location.state} className="text-mint hover:underline">
            {isSignup ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </Card>
    </div>
  );
}
