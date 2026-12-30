import { useState } from 'react';
import { customAuth, type CustomUser } from '../lib/customAuth';
import { IconArrowLeft, IconEye } from './PortalIcons';

type AuthPanelProps = {
  initialMode?: 'signin' | 'signup';
  onAuthenticated?: (user: CustomUser) => void;
};

export function AuthPanel({ initialMode = 'signin', onAuthenticated }: AuthPanelProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetEmailVerified, setResetEmailVerified] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const switchMode = (next: 'signin' | 'signup' | 'forgot') => {
    setMode(next);
    setMessage('');
    setResetEmailVerified(false);
    if (next !== 'signin') setSuccessMessage('');
    if (next === 'signin' || next === 'signup') {
      window.location.hash = next === 'signup' ? '#signup' : '#login';
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage('');
    setSuccessMessage('');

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
    if ((mode === 'signup' || (mode === 'forgot' && resetEmailVerified)) && password.length < 8) {
      setMessage('Password must be at least 8 characters long.');
      return;
    }
    if (mode === 'forgot' && resetEmailVerified && password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'forgot') {
        if (!resetEmailVerified) {
          await customAuth('checkResetEmail', { email: trimmedEmail });
          setResetEmailVerified(true);
          setSuccessMessage('Account verified. Create your new password below.');
          return;
        }
        await customAuth('resetPasswordByEmail', {
          email: trimmedEmail,
          newPassword: password,
        });
        setPassword('');
        setConfirmPassword('');
        setResetEmailVerified(false);
        setMode('signin');
        setSuccessMessage('Password updated successfully. Sign in with your new password.');
        return;
      }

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
                aria-selected={mode === 'signin' || mode === 'forgot'}
                className={mode !== 'signup' ? 'is-active' : ''}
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
            <h2>
              {mode === 'signin'
                ? 'Welcome back'
                : mode === 'signup'
                  ? 'Create your account'
                  : 'Reset your password'}
            </h2>
            <p>
              {mode === 'signin'
                ? 'Sign in to access your courses, SQL Studio, and submissions.'
                : mode === 'signup'
                  ? 'Create your profile and request access to start learning.'
                  : resetEmailVerified
                    ? 'Email verified. Choose a new password for your account.'
                    : 'Enter your registered email to verify your approved account.'}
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
              <span className="v2-auth-pw-head">
                <span>Email</span>
                {mode === 'forgot' && resetEmailVerified && (
                  <button
                    type="button"
                    className="v2-auth-forgot-link"
                    onClick={() => {
                      setResetEmailVerified(false);
                      setPassword('');
                      setConfirmPassword('');
                      setSuccessMessage('');
                      setMessage('');
                    }}
                  >
                    Change email
                  </button>
                )}
              </span>
              <input
                type="email"
                required
                value={email}
                readOnly={mode === 'forgot' && resetEmailVerified}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
              />
            </label>
            {(mode !== 'forgot' || resetEmailVerified) && (
              <label>
                <span className="v2-auth-pw-head">
                  <span>{mode === 'forgot' ? 'New password' : 'Password'}</span>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      className="v2-auth-forgot-link"
                      onClick={() => switchMode('forgot')}
                    >
                      Forgot password?
                    </button>
                  )}
                </span>
                <div className="v2-auth-pw-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    minLength={mode === 'signup' || mode === 'forgot' ? 8 : 1}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'signup' || mode === 'forgot'
                        ? 'At least 8 characters'
                        : 'Enter your password'
                    }
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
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
            )}
            {mode === 'forgot' && resetEmailVerified && (
              <label>
                Confirm new password
                <input
                  type={showPassword ? 'text' : 'password'}
                  minLength={8}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                />
              </label>
            )}
            {successMessage && (
              <div className="v2-form-success" role="status">
                {successMessage}
              </div>
            )}
            {message && (
              <div className="v2-form-error" role="alert">
                {message}
              </div>
            )}
            <button type="submit" className="v2-primary v2-auth-submit" disabled={loading}>
              {loading
                ? 'Working…'
                : mode === 'signin'
                  ? 'Sign in ↗'
                  : mode === 'signup'
                    ? 'Create account ↗'
                    : resetEmailVerified
                      ? 'Update password ↗'
                      : 'Verify email ↗'}
            </button>
          </form>

          <p className="v2-auth-foot">
            {mode === 'signin' ? (
              <>
                New here?{' '}
                <button type="button" onClick={() => switchMode('signup')}>
                  Create an account
                </button>
              </>
            ) : (
              <>
                {mode === 'signup' ? 'Already registered? ' : 'Remembered your password? '}
                <button type="button" onClick={() => switchMode('signin')}>
                  Back to sign in
                </button>
              </>
            )}
          </p>
        </section>
      </section>
    </main>
  );
}
