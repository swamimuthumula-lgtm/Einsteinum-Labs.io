import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  customAuth,
  CustomAuthError,
  getCustomToken,
  type AdminUserRecord,
  type CustomUser,
  type SubmissionRecord,
} from '../lib/customAuth';
import type { PortalView } from './PortalShell';
import { PortalListSkeleton } from './PortalSkeleton';
import {
  getPortalCache,
  setPortalCache,
  type CachedOverviewSummary,
} from '../lib/portalCache';
import {
  IconArrowRight,
  IconBook,
  IconCheck,
  IconClock,
  IconDatabase,
  IconFileText,
  IconLayers,
  IconTerminal,
  IconUpload,
  IconUsers,
} from './PortalIcons';

type CourseSummary = {
  id: string;
  slug: string;
  title: string;
  level: string | null;
  duration: string | null;
  moduleCount: number;
  topicCount: number;
};

type DatabaseDashboardProps = {
  user: CustomUser;
  onNavigate: (view: PortalView) => void;
  onAuthExpired: () => void;
};

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx + 1).toUpperCase() : 'FILE';
}

function statusMeta(status: SubmissionRecord['status']) {
  if (status === 'reviewed') return { label: 'Reviewed', cls: 'green' };
  if (status === 'in_review') return { label: 'In review', cls: 'blue' };
  if (status === 'needs_revision') return { label: 'Needs revision', cls: 'red' };
  return { label: 'Submitted', cls: 'yellow' };
}

function getInitials(name: string | null, email: string | null): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function DatabaseDashboard({ user, onNavigate, onAuthExpired }: DatabaseDashboardProps) {
  const isAdmin = user.role === 'admin';
  const cacheKey = `overview:${user.id}`;
  const [loading, setLoading] = useState(() => !getPortalCache<CachedOverviewSummary>(cacheKey));
  const [error, setError] = useState('');
  const [courses, setCourses] = useState<CourseSummary[]>(
    () => getPortalCache<CachedOverviewSummary>(cacheKey)?.courses ?? [],
  );
  const [totalModules, setTotalModules] = useState(
    () => getPortalCache<CachedOverviewSummary>(cacheKey)?.totalModules ?? 0,
  );
  const [totalTopics, setTotalTopics] = useState(
    () => getPortalCache<CachedOverviewSummary>(cacheKey)?.totalTopics ?? 0,
  );
  const [users, setUsers] = useState<AdminUserRecord[]>(
    () => getPortalCache<CachedOverviewSummary>(cacheKey)?.users ?? [],
  );
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(
    () => getPortalCache<CachedOverviewSummary>(cacheKey)?.submissions ?? [],
  );

  useEffect(() => {
    if (getPortalCache<CachedOverviewSummary>(cacheKey)) {
      return;
    }
    let cancelled = false;

    const load = async () => {
      try {
        const token = getCustomToken();
        const [coursesRes, modulesRes, topicsRes, usersAttempt, subsAttempt, enrollAttempt] =
          await Promise.all([
            supabase.from('courses').select('id, slug, title, level, duration').order('title'),
            supabase.from('course_modules').select('id, course_id'),
            supabase.from('course_topics').select('id, module_id'),
            token && isAdmin
              ? customAuth('admin.listUsers', { token, filter: 'all' }).then(
                  (val) => ({ ok: true as const, val }),
                  (err: unknown) => ({ ok: false as const, err }),
                )
              : Promise.resolve({ ok: true as const, val: null }),
            token
              ? (isAdmin
                  ? customAuth('admin.listSubmissions', { token, filter: 'all' })
                  : customAuth('student.listSubmissions', { token })
                ).then(
                  (val) => ({ ok: true as const, val }),
                  (err: unknown) => ({ ok: false as const, err }),
                )
              : Promise.resolve({ ok: true as const, val: null }),
            token && !isAdmin
              ? customAuth('student.listEnrollments', { token }).then(
                  (val) => ({ ok: true as const, val }),
                  (err: unknown) => ({ ok: false as const, err }),
                )
              : Promise.resolve({ ok: true as const, val: null }),
          ]);

        if (coursesRes.error || modulesRes.error || topicsRes.error) {
          throw new Error('Unable to load course catalog data.');
        }

        const modRows = (modulesRes.data ?? []) as Array<{ id: string; course_id: string }>;
        const topicRows = (topicsRes.data ?? []) as Array<{ id: string; module_id: string }>;

        const modToCourse = new Map<string, string>();
        const modCountByCourse = new Map<string, number>();
        for (const m of modRows) {
          modToCourse.set(m.id, m.course_id);
          modCountByCourse.set(m.course_id, (modCountByCourse.get(m.course_id) ?? 0) + 1);
        }

        const topicCountByCourse = new Map<string, number>();
        for (const t of topicRows) {
          const cid = modToCourse.get(t.module_id);
          if (cid) topicCountByCourse.set(cid, (topicCountByCourse.get(cid) ?? 0) + 1);
        }

        const allSummaries: CourseSummary[] = (coursesRes.data ?? []).map((c) => ({
          id: c.id,
          slug: c.slug,
          title: c.title,
          level: c.level,
          duration: c.duration,
          moduleCount: modCountByCourse.get(c.id) ?? 0,
          topicCount: topicCountByCourse.get(c.id) ?? 0,
        }));

        const enrollments =
          enrollAttempt.ok && enrollAttempt.val ? enrollAttempt.val.enrollments ?? [] : [];
        const enrolledIds = new Set(enrollments.map((e) => e.course_id));
        const summaries: CourseSummary[] = isAdmin
          ? allSummaries
          : enrolledIds.size > 0
            ? allSummaries.filter((c) => enrolledIds.has(c.id))
            : (() => {
                const def = allSummaries.find((c) => c.slug === 'snowflake') ?? allSummaries[0];
                return def ? [def] : [];
              })();

        const visibleModulesCount = summaries.reduce((acc, c) => acc + c.moduleCount, 0);
        const visibleTopicsCount = summaries.reduce((acc, c) => acc + c.topicCount, 0);

        if (
          !usersAttempt.ok &&
          usersAttempt.err instanceof CustomAuthError &&
          usersAttempt.err.status === 401
        ) {
          if (!cancelled) onAuthExpired();
          return;
        }
        if (
          !subsAttempt.ok &&
          subsAttempt.err instanceof CustomAuthError &&
          subsAttempt.err.status === 401
        ) {
          if (!cancelled) onAuthExpired();
          return;
        }

        const nextUsers = usersAttempt.ok && usersAttempt.val ? usersAttempt.val.users ?? [] : [];
        const nextSubmissions =
          subsAttempt.ok && subsAttempt.val ? subsAttempt.val.submissions ?? [] : [];

        setPortalCache<CachedOverviewSummary>(cacheKey, {
          courses: summaries,
          totalModules: visibleModulesCount,
          totalTopics: visibleTopicsCount,
          users: nextUsers,
          submissions: nextSubmissions,
        });

        if (!cancelled) {
          setCourses(summaries);
          setTotalModules(visibleModulesCount);
          setTotalTopics(visibleTopicsCount);
          setUsers(nextUsers);
          setSubmissions(nextSubmissions);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load workspace overview.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [cacheKey, isAdmin, onAuthExpired]);

  const firstName = (user.full_name || user.email).trim().split(/\s+/)[0];
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const pendingUsers = users.filter((u) => u.approval_status === 'pending');
  const approvedUsersCount = users.filter((u) => u.approval_status === 'approved').length;
  const openSubmissions = submissions.filter(
    (s) => s.status === 'submitted' || s.status === 'in_review',
  );
  const reviewedSubmissions = submissions.filter((s) => s.status === 'reviewed');

  return (
    <div className="portal-content">
      <div className="portal-page-heading ov-header">
        <div>
          <span className="ov-date">{todayLabel}</span>
          <h1>Welcome back, {firstName}</h1>
          <p>
            {isAdmin
              ? 'Here is a live summary of learners, course content, and assignment reviews.'
              : 'Continue your learning paths, practice SQL, and track mentor feedback.'}
          </p>
        </div>

        <div className="portal-lesson-topbar-actions">
          <button
            type="button"
            className="portal-secondary"
            onClick={() => onNavigate('sql-practice')}
          >
            <IconDatabase size={15} />
            SQL Studio
          </button>
          <button
            type="button"
            className="portal-secondary"
            onClick={() => onNavigate('python-practice')}
          >
            <IconTerminal size={15} />
            Python Studio
          </button>
          <button
            type="button"
            className="portal-primary"
            onClick={() => onNavigate(isAdmin ? 'submissions' : 'course')}
          >
            {isAdmin ? 'Review submissions' : 'Continue learning'}
            <IconArrowRight size={15} />
          </button>
        </div>
      </div>

      {error && (
        <div className="v2-form-error portal-banner" role="alert">
          {error}
        </div>
      )}

      {/* Live KPI Row */}
      {isAdmin ? (
        <div className="ov-kpi-grid">
          <button type="button" className="ov-kpi-card" onClick={() => onNavigate('admin')}>
            <div className="ov-kpi-top">
              <span>Learners</span>
              <i className="ov-kpi-icon">
                <IconUsers size={15} />
              </i>
            </div>
            <strong>{loading ? <span className="portal-skel portal-skel-kpi" /> : users.length}</strong>
            <small>{loading ? <span className="portal-skel portal-skel-sub" /> : `${approvedUsersCount} approved accounts`}</small>
          </button>

          <button type="button" className="ov-kpi-card" onClick={() => onNavigate('admin')}>
            <div className="ov-kpi-top">
              <span>Pending access</span>
              <i className={`ov-kpi-icon ${pendingUsers.length > 0 ? 'is-amber' : ''}`}>
                <IconClock size={15} />
              </i>
            </div>
            <strong className={pendingUsers.length > 0 ? 'is-amber' : ''}>
              {loading ? <span className="portal-skel portal-skel-kpi" /> : pendingUsers.length}
            </strong>
            <small>
              {loading
                ? <span className="portal-skel portal-skel-sub" />
                : pendingUsers.length > 0
                  ? 'Awaiting admin approval'
                  : 'All caught up'}
            </small>
          </button>

          <button type="button" className="ov-kpi-card" onClick={() => onNavigate('submissions')}>
            <div className="ov-kpi-top">
              <span>Submissions queue</span>
              <i className={`ov-kpi-icon ${openSubmissions.length > 0 ? 'is-blue' : ''}`}>
                <IconUpload size={15} />
              </i>
            </div>
            <strong className={openSubmissions.length > 0 ? 'is-blue' : ''}>
              {loading ? <span className="portal-skel portal-skel-kpi" /> : openSubmissions.length}
            </strong>
            <small>
              {loading ? <span className="portal-skel portal-skel-sub" /> : `${reviewedSubmissions.length} already reviewed`}
            </small>
          </button>

          <button type="button" className="ov-kpi-card" onClick={() => onNavigate('course')}>
            <div className="ov-kpi-top">
              <span>Course catalog</span>
              <i className="ov-kpi-icon is-teal">
                <IconBook size={15} />
              </i>
            </div>
            <strong>{loading ? <span className="portal-skel portal-skel-kpi" /> : courses.length}</strong>
            <small>
              {loading
                ? <span className="portal-skel portal-skel-sub" />
                : `${plural(totalModules, 'module')} · ${plural(totalTopics, 'topic')}`}
            </small>
          </button>
        </div>
      ) : (
        <div className="ov-kpi-grid">
          <button type="button" className="ov-kpi-card" onClick={() => onNavigate('course')}>
            <div className="ov-kpi-top">
              <span>Available courses</span>
              <i className="ov-kpi-icon is-teal">
                <IconBook size={15} />
              </i>
            </div>
            <strong>{loading ? <span className="portal-skel portal-skel-kpi" /> : courses.length}</strong>
            <small>{loading ? <span className="portal-skel portal-skel-sub" /> : `${plural(totalModules, 'module')} published`}</small>
          </button>

          <button type="button" className="ov-kpi-card" onClick={() => onNavigate('course')}>
            <div className="ov-kpi-top">
              <span>Learning topics</span>
              <i className="ov-kpi-icon">
                <IconLayers size={15} />
              </i>
            </div>
            <strong>{loading ? <span className="portal-skel portal-skel-kpi" /> : totalTopics}</strong>
            <small>Lessons &amp; hands-on labs</small>
          </button>

          <button type="button" className="ov-kpi-card" onClick={() => onNavigate('submissions')}>
            <div className="ov-kpi-top">
              <span>My submissions</span>
              <i className="ov-kpi-icon is-blue">
                <IconUpload size={15} />
              </i>
            </div>
            <strong>{loading ? <span className="portal-skel portal-skel-kpi" /> : submissions.length}</strong>
            <small>
              {loading
                ? <span className="portal-skel portal-skel-sub" />
                : openSubmissions.length > 0
                  ? `${openSubmissions.length} awaiting review`
                  : 'Upload anytime'}
            </small>
          </button>

          <button type="button" className="ov-kpi-card" onClick={() => onNavigate('submissions')}>
            <div className="ov-kpi-top">
              <span>Reviewed work</span>
              <i className="ov-kpi-icon is-green">
                <IconCheck size={15} />
              </i>
            </div>
            <strong className="is-green">{loading ? <span className="portal-skel portal-skel-kpi" /> : reviewedSubmissions.length}</strong>
            <small>With mentor feedback</small>
          </button>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="ov-main-grid">
        {isAdmin ? (
          <>
            <section className="portal-panel ov-list-panel">
              <div className="portal-panel-heading">
                <div className="portal-curriculum-title">
                  <h2>Recent submissions</h2>
                  <small>Latest deliverables uploaded by students.</small>
                </div>
                <button
                  type="button"
                  className="portal-secondary portal-btn-sm"
                  onClick={() => onNavigate('submissions')}
                >
                  View all <IconArrowRight size={13} />
                </button>
              </div>

              {loading ? (
                <PortalListSkeleton rows={3} label="Loading submissions…" />
              ) : submissions.length === 0 ? (
                <div className="ov-empty">
                  <IconFileText size={18} />
                  <span>No student submissions yet.</span>
                </div>
              ) : (
                <div className="ov-rows">
                  {submissions.slice(0, 5).map((item) => {
                    const meta = statusMeta(item.status);
                    return (
                      <button
                        type="button"
                        key={item.id}
                        className="ov-row"
                        onClick={() => onNavigate('submissions')}
                      >
                        <span className="sub-file-badge ov-badge">{getExt(item.file_name)}</span>
                        <span className="ov-row-copy">
                          <b>{item.file_name}</b>
                          <small>
                            {item.users?.full_name || item.users?.email || 'Learner'} ·{' '}
                            {item.courses?.title ?? 'Course'}
                          </small>
                        </span>
                        <span className={`portal-chip ${meta.cls}`}>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="portal-panel ov-list-panel">
              <div className="portal-panel-heading">
                <div className="portal-curriculum-title">
                  <h2>Access requests</h2>
                  <small>New learners awaiting approval.</small>
                </div>
                <button
                  type="button"
                  className="portal-secondary portal-btn-sm"
                  onClick={() => onNavigate('admin')}
                >
                  Manage <IconArrowRight size={13} />
                </button>
              </div>

              {loading ? (
                <PortalListSkeleton rows={3} label="Loading requests…" />
              ) : pendingUsers.length === 0 ? (
                <div className="ov-empty">
                  <IconCheck size={18} />
                  <span>All caught up — no pending access requests.</span>
                </div>
              ) : (
                <div className="ov-rows">
                  {pendingUsers.slice(0, 5).map((person) => (
                    <button
                      type="button"
                      key={person.id}
                      className="ov-row"
                      onClick={() => onNavigate('admin')}
                    >
                      <span className="portal-avatar">
                        {getInitials(person.full_name, person.email)}
                      </span>
                      <span className="ov-row-copy">
                        <b>{person.full_name || 'New learner'}</b>
                        <small>{person.email}</small>
                      </span>
                      <span className="portal-chip yellow">Pending</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            <section className="portal-panel ov-list-panel">
              <div className="portal-panel-heading">
                <div className="portal-curriculum-title">
                  <h2>Learning tracks</h2>
                  <small>Select a program to browse modules, videos, and labs.</small>
                </div>
                <button
                  type="button"
                  className="portal-secondary portal-btn-sm"
                  onClick={() => onNavigate('course')}
                >
                  Open courses <IconArrowRight size={13} />
                </button>
              </div>

              {loading ? (
                <PortalListSkeleton rows={3} label="Loading tracks…" />
              ) : (
                <div className="ov-rows">
                  {courses.map((course) => (
                    <button
                      type="button"
                      key={course.id}
                      className="ov-row"
                      onClick={() => onNavigate('course')}
                    >
                      <span className="ov-course-icon">
                        <IconBook size={15} />
                      </span>
                      <span className="ov-row-copy">
                        <b>{course.title}</b>
                        <small>
                          {course.level ?? 'All levels'} · {plural(course.moduleCount, 'module')} ·{' '}
                          {plural(course.topicCount, 'topic')}
                        </small>
                      </span>
                      <IconArrowRight size={15} className="ov-row-arrow" />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="portal-panel ov-list-panel">
              <div className="portal-panel-heading">
                <div className="portal-curriculum-title">
                  <h2>Recent submissions</h2>
                  <small>Latest files and mentor reviews.</small>
                </div>
                <button
                  type="button"
                  className="portal-secondary portal-btn-sm"
                  onClick={() => onNavigate('submissions')}
                >
                  View all <IconArrowRight size={13} />
                </button>
              </div>

              {loading ? (
                <PortalListSkeleton rows={3} label="Loading submissions…" />
              ) : submissions.length === 0 ? (
                <div className="ov-empty">
                  <IconUpload size={18} />
                  <span>No files uploaded yet. Submit your first assignment anytime.</span>
                </div>
              ) : (
                <div className="ov-rows">
                  {submissions.slice(0, 4).map((item) => {
                    const meta = statusMeta(item.status);
                    return (
                      <button
                        type="button"
                        key={item.id}
                        className="ov-row"
                        onClick={() => onNavigate('submissions')}
                      >
                        <span className="sub-file-badge ov-badge">{getExt(item.file_name)}</span>
                        <span className="ov-row-copy">
                          <b>{item.file_name}</b>
                          <small>
                            {item.feedback
                              ? `Feedback: ${item.feedback}`
                              : item.courses?.title ?? 'Uploaded'}
                          </small>
                        </span>
                        <span className={`portal-chip ${meta.cls}`}>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Bottom Row: Courses Overview / SQL Studio Callout */}
      {isAdmin ? (
        <section className="portal-panel ov-catalog-panel">
          <div className="portal-panel-heading">
            <div className="portal-curriculum-title">
              <h2>Published courses</h2>
              <small>Manage modules, topics, video links, and downloadable class files.</small>
            </div>
            <button
              type="button"
              className="portal-primary portal-btn-sm"
              onClick={() => onNavigate('course')}
            >
              Manage content <IconArrowRight size={13} />
            </button>
          </div>
          <div className="ov-course-grid">
            {courses.map((course) => (
              <button
                type="button"
                key={course.id}
                className="ov-course-card"
                onClick={() => onNavigate('course')}
              >
                <strong>{course.title}</strong>
                <small>{course.level ?? 'All levels'}</small>
                <div className="ov-course-meta">
                  <span>{plural(course.moduleCount, 'module')}</span>
                  <span>·</span>
                  <span>{plural(course.topicCount, 'topic')}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="ov-studio-banner">
          <div>
            <h2>Practice SQL &amp; Python right in your browser</h2>
            <p>
              Query Retail Analytics and People Operations in SQL Studio, or run Python 3.12 data
              pipelines in Python Studio and send .sql / .py files straight to Submissions.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="portal-secondary"
              onClick={() => onNavigate('python-practice')}
            >
              <IconTerminal size={15} />
              Open Python Studio
            </button>
            <button
              type="button"
              className="portal-primary"
              onClick={() => onNavigate('sql-practice')}
            >
              <IconDatabase size={15} />
              Open SQL Studio
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
