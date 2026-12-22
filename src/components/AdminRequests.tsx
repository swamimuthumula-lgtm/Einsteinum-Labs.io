import { useEffect, useState } from 'react';
import {
  customAuth,
  CustomAuthError,
  getCustomToken,
  type AdminUserRecord,
} from '../lib/customAuth';
import { COURSES_DATA } from '../data/coursesData';
import { PortalListSkeleton } from './PortalSkeleton';

type Filter = 'pending' | 'approved' | 'rejected' | 'all';

type AdminRequestsProps = {
  onAuthExpired: () => void;
};

export function AdminRequests({ onAuthExpired }: AdminRequestsProps) {
  const [filter, setFilter] = useState<Filter>('pending');
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState('');
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [courseByUser, setCourseByUser] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const requestKey = `${filter}:${refreshTick}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let cancelled = false;

    const fetchUsers = async () => {
      const token = getCustomToken();
      if (!token) {
        onAuthExpired();
        return;
      }

      try {
        let nextUsers: AdminUserRecord[] = [];
        try {
          const res = await customAuth('admin.listUsers', { token, filter });
          nextUsers = res.users ?? [];
        } catch (err) {
          if (err instanceof CustomAuthError && err.status === 401) {
            if (!cancelled) onAuthExpired();
            return;
          }
          // Fall back to admin.listPending if the deployed function predates admin.listUsers.
          if (filter === 'pending') {
            const fallback = await customAuth('admin.listPending', { token });
            nextUsers = fallback.users ?? [];
          } else {
            throw err;
          }
        }
        if (!cancelled) {
          setError('');
          setUsers(nextUsers);
        }
      } catch (err) {
        if (err instanceof CustomAuthError && err.status === 401) {
          if (!cancelled) onAuthExpired();
          return;
        }
        if (!cancelled) {
          setUsers([]);
          const detail = err instanceof Error ? err.message : 'Unable to load learner requests.';
          setError(
            detail.includes('Unknown action')
              ? 'The deployed custom-auth Edge Function is outdated and does not support admin actions yet. Redeploy supabase/functions/custom-auth to enable approvals and enrollment.'
              : detail,
          );
        }
      } finally {
        if (!cancelled) setLoadedKey(requestKey);
      }
    };

    void fetchUsers();
    return () => {
      cancelled = true;
    };
  }, [filter, onAuthExpired, requestKey]);

  const refresh = () => setRefreshTick((tick) => tick + 1);

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setBusyId(id);
    setError('');
    setMessage('');
    try {
      await customAuth('admin.updateApproval', { token, userId: id, status });
      setMessage(status === 'approved' ? 'Learner approved.' : 'Learner request rejected.');
      refresh();
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to update learner status.');
    } finally {
      setBusyId(null);
    }
  };

  const approveAndEnroll = async (id: string) => {
    const token = getCustomToken();
    const courseSlug = courseByUser[id];
    if (!token) {
      onAuthExpired();
      return;
    }
    if (!courseSlug) {
      setError('Choose a course before approving and enrolling this learner.');
      return;
    }

    setBusyId(id);
    setError('');
    setMessage('');
    try {
      await customAuth('admin.updateApproval', { token, userId: id, status: 'approved' });
      await customAuth('admin.enrollUser', { token, userId: id, courseSlug });
      setMessage('Learner approved and enrolled successfully.');
      refresh();
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to approve and enroll learner.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="portal-content">
      <div className="portal-page-heading">
        <div>
          <h1>Learner access requests</h1>
          <p>Review pending requests, inspect account status, and assign the right course.</p>
        </div>
        <button
          type="button"
          className="portal-secondary"
          onClick={refresh}
          disabled={loading}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div className="portal-filter-tabs" role="tablist" aria-label="Filter learners by status">
        {(['pending', 'approved', 'rejected', 'all'] as Filter[]).map((item) => (
          <button
            type="button"
            key={item}
            role="tab"
            aria-selected={filter === item}
            className={filter === item ? 'active' : ''}
            onClick={() => setFilter(item)}
          >
            {item[0].toUpperCase() + item.slice(1)}
          </button>
        ))}
      </div>

      {error && (
        <div className="v2-form-error portal-banner" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="portal-success-banner" role="status">
          {message}
        </div>
      )}

      <section className="portal-panel portal-table">
        <div className="portal-panel-heading">
          <h2>{filter === 'all' ? 'All learners' : `${filter[0].toUpperCase() + filter.slice(1)} learners`}</h2>
          <span className="portal-count-pill">
            {loading ? 'Loading…' : `${users.length} record${users.length === 1 ? '' : 's'}`}
          </span>
        </div>

        {loading ? (
          <PortalListSkeleton rows={4} label="Loading learner requests…" />
        ) : users.length === 0 ? (
          <p className="portal-muted portal-empty-note">
            {error ? 'Unable to display records until the error above is resolved.' : `No ${filter === 'all' ? '' : `${filter} `}accounts found.`}
          </p>
        ) : (
          users.map((record) => {
            const label = record.full_name || record.email || 'U';
            const initials = label
              .split(/\s+/)
              .map((part) => part[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            const isPending = record.approval_status === 'pending';
            const isBusy = busyId === record.id;

            return (
              <div className="portal-student-row" key={record.id}>
                <span className="portal-avatar">{initials}</span>
                <div>
                  <b>{record.full_name || 'New learner'}</b>
                  <small>
                    {record.email} · Joined {new Date(record.created_at).toLocaleDateString()}
                  </small>
                </div>

                <span
                  className={`portal-chip ${
                    record.approval_status === 'approved'
                      ? 'green'
                      : record.approval_status === 'rejected'
                        ? 'red'
                        : 'yellow'
                  }`}
                >
                  {record.approval_status}
                </span>

                {isPending ? (
                  <>
                    <select
                      className="portal-course-select"
                      value={courseByUser[record.id] ?? ''}
                      onChange={(event) =>
                        setCourseByUser((current) => ({
                          ...current,
                          [record.id]: event.target.value,
                        }))
                      }
                      aria-label={`Course for ${record.full_name || record.email}`}
                      disabled={isBusy}
                    >
                      <option value="">Assign course</option>
                      {COURSES_DATA.map((course) => (
                        <option key={course.slug} value={course.slug}>
                          {course.title}
                        </option>
                      ))}
                    </select>
                    <div className="portal-row-actions">
                      <button
                        type="button"
                        className="portal-primary"
                        disabled={isBusy}
                        onClick={() => void approveAndEnroll(record.id)}
                      >
                        {isBusy ? 'Saving…' : 'Approve & enroll'}
                      </button>
                      <button
                        type="button"
                        className="portal-secondary"
                        disabled={isBusy}
                        onClick={() => void updateStatus(record.id, 'rejected')}
                      >
                        Reject
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="portal-row-actions">
                    {record.approval_status === 'rejected' && (
                      <button
                        type="button"
                        className="portal-secondary"
                        disabled={isBusy}
                        onClick={() => void updateStatus(record.id, 'approved')}
                      >
                        Approve
                      </button>
                    )}
                    {record.approval_status === 'approved' && record.role !== 'admin' && (
                      <button
                        type="button"
                        className="portal-secondary"
                        disabled={isBusy}
                        onClick={() => void updateStatus(record.id, 'rejected')}
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
