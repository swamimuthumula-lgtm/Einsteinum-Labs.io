import { useState } from 'react';
import { customAuth, type CustomUser } from '../lib/customAuth';
import { IconArrowLeft, IconEye } from './PortalIcons';

type AuthPanelProps = {
  initialMode?: 'signin' | 'signup';
  onAuthenticated?: (user: CustomUser) => void;
};

export function AuthPanel({ initialMode = 'signin', onAuthenticated }: AuthPanelProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next);
    setMessage('');
    window.location.hash = next === 'signup' ? '#signup' : '#login';
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage('');

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (mode === 'signup' && trimmedName.length < 2) {
      setMessage('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setMessage('Please enter a valid email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setMessage('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        await customAuth('signup', {
          fullName: trimmedName,
          email: trimmedEmail,
          password,
        });
        window.location.hash = '#pending';
        return;
      }

      const { user } = await customAuth('login', {
        email: trimmedEmail,
        password,
      });

      if (!user) {
        setMessage('Unable to load your account profile. Please try again.');
        return;
      }

      if (user.approval_status !== 'approved') {
        onAuthenticated?.(user);
        window.location.hash = '#portal';
        return;
      }

      onAuthenticated?.(user);
      window.location.hash = user.role === 'admin' ? '#portal-admin' : '#portal';
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Unable to complete the request. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="v2-auth-page">
      <section className="v2-auth-shell" aria-label="Portal authentication">
        <aside className="v2-auth-aside">
          <a className="v2-brand" href="#top">
            <span className="v2-brand-mark">E</span> EinsteiniumLabs.io
          </a>
          <div>
            <span className="v2-section-kicker">Career-ready learning</span>
            <h1>Build what’s next.</h1>
            <p>One focused workspace for your data and AI learning path.</p>
            <ul>
              <li>Practical lessons and guided projects</li>
              <li>Progress that stays in one place</li>
              <li>Built for serious builders</li>
            </ul>
          </div>
          <small>EinsteiniumLabs.io · Member portal</small>
        </aside>

        <section className="v2-auth-form">
          <div className="v2-auth-topbar">
            <div className="v2-auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={mode === 'signin' ? 'is-active' : ''}
                onClick={() => switchMode('signin')}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={mode === 'signup' ? 'is-active' : ''}
                onClick={() => switchMode('signup')}
              >
                Sign up
              </button>
            </div>
            <a className="v2-auth-home" href="#top">
              <IconArrowLeft size={14} /> Home
            </a>
          </div>

          <div className="v2-auth-heading">
            <span className="v2-section-kicker">Member portal</span>
            <h2>{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h2>
            <p>
              {mode === 'signin'
                ? 'Sign in to access your courses, SQL Studio, and submissions.'
                : 'Create your profile and request access to start learning.'}
            </p>
          </div>

          <form onSubmit={submit} noValidate>
            {mode === 'signup' && (
              <label>
                Full name
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
              />
            </label>
            <label>
              <span>Password</span>
              <div className="v2-auth-pw-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  minLength={mode === 'signup' ? 8 : 1}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                />
                <button
                  type="button"
                  className="v2-auth-pw-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <IconEye size={15} />
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
            </label>
            {message && (
              <div className="v2-form-error" role="alert">
                {message}
              </div>
            )}
            <button type="submit" className="v2-primary v2-auth-submit" disabled={loading}>
              {loading ? 'Working…' : mode === 'signin' ? 'Sign in ↗' : 'Create account ↗'}
            </button>
          </form>

          <p className="v2-auth-foot">
            {mode === 'signin' ? 'New here? ' : 'Already registered? '}
            <button
              type="button"
              onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
            >
              {mode === 'signin' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </section>
      </section>
    </main>
  );
}
