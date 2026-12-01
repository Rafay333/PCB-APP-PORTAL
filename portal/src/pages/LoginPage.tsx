import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getRememberedEmail, setRememberedEmail } from '../api/client';

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.body.classList.add('login-body');
    return () => document.body.classList.remove('login-body');
  }, []);

  useEffect(() => {
    void (async () => {
      const saved = await getRememberedEmail();
      if (saved.remember) {
        setRemember(true);
        setEmail(saved.email);
      }
    })();
  }, []);

  if (!loading && user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      await setRememberedEmail(remember, email.trim());
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-stage">
      <header className="login-topbar">
        <div className="login-topbar-brand">
          <img className="pcb-login-logo" src="/pcb-logo.png" alt="Pakistan Cricket Board" />
        </div>
        <div className="login-topbar-meta">
          <i className="bi bi-shield-lock" aria-hidden />
          Secure admin access
        </div>
      </header>

      <div className="login-body-grid">
        <section className="login-welcome">
          <img className="login-welcome-logo" src="/pcb-logo.png" alt="Pakistan Cricket Board" />
          <p className="welcome-kicker">PAKISTAN CRICKET BOARD</p>
          <h1>Smart Employee Portal</h1>
          <p className="welcome-tagline">
            Regional ground staff — attendance, HR, and face enrollment in one place.
          </p>
        </section>

        <div className="login-form-wrap">
          <form className="login-card" onSubmit={onSubmit}>
            <p className="eyebrow">ADMINISTRATOR SIGN-IN</p>
            <h2>Welcome back</h2>
            <p className="hint">Email and password assigned by your super administrator.</p>

            {error ? (
              <div className="login-alert" role="alert">
                {error}
              </div>
            ) : null}

            <div className="password-row">
              <label className="field-label mb-0" htmlFor="email">
                Email address
              </label>
            </div>
            <div className="input-with-icon">
              <i className="bi bi-envelope leading" aria-hidden />
              <input
                id="email"
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="password-row">
              <label className="field-label mb-0" htmlFor="password">
                Password
              </label>
            </div>
            <div className="input-with-icon">
              <i className="bi bi-key leading" aria-hidden />
              <input
                id="password"
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <div className="form-check">
              <input
                className="form-check-input"
                type="checkbox"
                id="remember"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <label className="form-check-label" htmlFor="remember">
                Remember me on this device
              </label>
            </div>

            <button type="submit" className="btn-signin" disabled={submitting}>
              <i className="bi bi-box-arrow-in-right" aria-hidden />
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>

      <p className="login-powered">
        Powered By <a href="https://www.aimatix.com">Aimatix</a>
      </p>
    </div>
  );
}
