import { clearCustomSession, getCustomToken } from '../lib/customAuth';

export function AccessPending({ onSignOut }: { onSignOut?: () => void }) {
  const hasToken = Boolean(getCustomToken());

  const handleSignOut = () => {
    clearCustomSession();
    onSignOut?.();
    window.location.hash = '#login';
  };

  return (
    <main className="v2-auth-page">
      <section className="v2-approval-card">
        <span className="v2-section-kicker">Access request received</span>
        <h1>Your request is pending.</h1>
        <p>
          Your account has been saved. An administrator at EinsteiniumLabs.io will review your
          request and approve access to the learning portal.
        </p>
        <div className="v2-approval-actions">
          <a className="v2-primary" href="#login">
            Return to sign in ↗
          </a>
          {hasToken && (
            <button type="button" className="v2-secondary v2-light-button" onClick={handleSignOut}>
              Sign out
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
