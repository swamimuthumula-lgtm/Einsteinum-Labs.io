import { clearCustomSession } from '../lib/customAuth';

export function ApprovalPending({
  status = 'pending',
  onSignOut,
}: {
  status?: 'pending' | 'rejected';
  onSignOut?: () => void;
}) {
  const rejected = status === 'rejected';

  const handleSignOut = () => {
    clearCustomSession();
    onSignOut?.();
    window.location.hash = '#login';
  };

  return (
    <main className="v2-auth-page">
      <section className="v2-approval-card">
        <span className="v2-section-kicker">Member portal</span>
        <h1>{rejected ? 'Access not approved.' : 'Your request is under review.'}</h1>
        <p>
          {rejected
            ? 'Your account request was not approved or you do not have permission for this section. Please contact the EinsteiniumLabs.io team if you think this is a mistake.'
            : 'Your account has been saved successfully. An administrator will review your access before you enter the learning workspace.'}
        </p>
        <div className="v2-approval-actions">
          <a className="v2-primary" href="#top">
            Back to home ↗
          </a>
          <button type="button" className="v2-secondary v2-light-button" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </section>
    </main>
  );
}
