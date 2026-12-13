import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { ErrorText } from '../components/ui';
import { useAuth } from '../context/AuthContext';

/** Login and registration share one layout; `mode` picks which form is shown. */
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isLogin) await login(email, password);
      else await register(name, email, password);
      const from = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong, please try again');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-64px)] max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <section className="hidden lg:block">
        <p className="font-mono text-sm text-accent">ADMIT ONE</p>
        <h1 className="mt-3 text-6xl leading-[0.95] font-extrabold tracking-tight">
          Your next
          <br />
          night out
          <br />
          <span className="text-accent">starts here.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg text-ink-soft">
          Concerts, conferences, sports and theatre. Find an event, pick your seats, and keep every ticket in one place.
        </p>
      </section>

      <section className="ticket mx-auto w-full max-w-md rounded-3xl bg-white p-8 shadow-xl" style={{ ['--perf' as string]: '86%' }}>
        <h2 className="text-3xl font-extrabold">{isLogin ? 'Welcome back' : 'Create an account'}</h2>
        <p className="mt-1 text-sm text-ink-soft">
          {isLogin ? 'Log in to browse and book events.' : 'It takes less than a minute.'}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {!isLogin && (
            <label className="block">
              <span className="label">Name</span>
              <input className="field" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </label>
          )}
          <label className="block">
            <span className="label">Email</span>
            <input
              className="field"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <input
              className="field"
              type="password"
              required
              minLength={isLogin ? undefined : 6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />
            {!isLogin && <span className="mt-1 block text-xs text-ink-soft">At least 6 characters.</span>}
          </label>

          <ErrorText>{error}</ErrorText>

          <button type="submit" className="btn-primary w-full !py-3" disabled={busy}>
            {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
          </button>
        </form>

        <div className="mt-8 border-t-2 border-dashed border-ink/10 pt-5 text-center text-sm text-ink-soft">
          {isLogin ? (
            <>
              New here?{' '}
              <Link to="/register" className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4">
                Log in
              </Link>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
