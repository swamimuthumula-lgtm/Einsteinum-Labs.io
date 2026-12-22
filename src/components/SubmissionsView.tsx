import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { PortalListSkeleton } from './PortalSkeleton';
import {
  getPortalCache,
  invalidatePortalCache,
  setPortalCache,
  type CachedCourseCatalog,
} from '../lib/portalCache';
import {
  customAuth,
  CustomAuthError,
  getCustomToken,
  type CustomUser,
  type SubmissionRecord,
} from '../lib/customAuth';
import {
  IconCheck,
  IconClose,
  IconDownload,
  IconEye,
  IconFileText,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUpload,
} from './PortalIcons';
import { SubmissionPreviewModal } from './SubmissionPreviewModal';

type CourseOption = { id: string; slug: string; title: string };
type ModuleOption = { id: string; course_id: string; module_number: number; title: string };
type TopicOption = { id: string; module_id: string; topic_number: number; title: string };
type StatusFilter = 'all' | SubmissionRecord['status'];

const ACCEPTED_EXTENSIONS = [
  '.sql',
  '.py',
  '.ipynb',
  '.doc',
  '.docx',
  '.pdf',
  '.txt',
  '.csv',
  '.xlsx',
  '.xls',
  '.md',
  '.zip',
];
const MAX_BYTES = 10 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function statusMeta(status: SubmissionRecord['status']) {
  if (status === 'reviewed') return { label: 'Reviewed', cls: 'green' };
  if (status === 'in_review') return { label: 'In review', cls: 'blue' };
  if (status === 'needs_revision') return { label: 'Needs revision', cls: 'red' };
  return { label: 'Submitted', cls: 'yellow' };
}

type SubmissionsViewProps = {
  user: CustomUser;
  onAuthExpired: () => void;
  initialFile?: File | null;
  initialNotes?: string;
  onConsumeInitial?: () => void;
  onOpenInSqlStudio?: (sql: string, fileName: string) => void;
};

export function SubmissionsView({
  user,
  onAuthExpired,
  initialFile = null,
  initialNotes = '',
  onConsumeInitial,
  onOpenInSqlStudio,
}: SubmissionsViewProps) {
  const isAdmin = user.role === 'admin';
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSubmitModal, setShowSubmitModal] = useState(Boolean(initialFile));
  const [previewItem, setPreviewItem] = useState<SubmissionRecord | null>(null);

  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [modules, setModules] = useState<ModuleOption[]>([]);
  const [topics, setTopics] = useState<TopicOption[]>([]);

  const [courseId, setCourseId] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [notes, setNotes] = useState(initialNotes);
  const [file, setFile] = useState<File | null>(initialFile);
  const [isDragging, setIsDragging] = useState(false);

  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(
    () => getPortalCache<SubmissionRecord[]>(`submissions:${user.id}`) ?? [],
  );
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState(() =>
    getPortalCache<SubmissionRecord[]>(`submissions:${user.id}`)
      ? `${isAdmin ? 'admin' : 'student'}:0`
      : '',
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(() =>
    initialFile
      ? `Attached "${initialFile.name}" from SQL Studio. Pick your course topic and click Submit assignment.`
      : '',
  );

  const [draftStatus, setDraftStatus] = useState<Record<string, SubmissionRecord['status']>>({});
  const [draftFeedback, setDraftFeedback] = useState<Record<string, string>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const requestKey = `${isAdmin ? 'admin' : 'student'}:${refreshTick}`;
  const loadingList = loadedKey !== requestKey;

  useEffect(() => {
    if (initialFile || initialNotes) {
      onConsumeInitial?.();
    }
  }, [initialFile, initialNotes, onConsumeInitial]);

  useEffect(() => {
    if (!showSubmitModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowSubmitModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSubmitModal]);

  // Load courses catalog only when the upload modal is opened.
  useEffect(() => {
    if (!showSubmitModal) return;
    let cancelled = false;

    const loadCourses = async () => {
      const cached = getPortalCache<CachedCourseCatalog>('courses');
      if (cached && !cancelled) {
        setCourses(cached);
        setCourseId((curr) => {
          if (curr && cached.some((c) => c.id === curr)) return curr;
          const def = cached.find((c) => c.slug === 'snowflake') ?? cached[0];
          return def?.id ?? '';
        });
        return;
      }

      try {
        const { data: allCourses, error: err } = await supabase
          .from('courses')
          .select('id, slug, title')
          .order('title');
        if (err) throw err;
        const list = (allCourses ?? []) as CourseOption[];
        if (!cancelled) {
          setCourses(list);
          const def = list.find((c) => c.slug === 'snowflake') ?? list[0];
          setCourseId((curr) => curr || def?.id || '');
        }
      } catch {
        // Non-fatal: form shows empty state cleanly.
      }
    };

    void loadCourses();
    return () => {
      cancelled = true;
    };
  }, [showSubmitModal]);

  // Load modules when course changes (only when modal is open).
  useEffect(() => {
    if (!showSubmitModal || !courseId) return;
    let cancelled = false;

    const loadModules = async () => {
      const { data } = await supabase
        .from('course_modules')
        .select('id, course_id, module_number, title')
        .eq('course_id', courseId)
        .order('module_number');
      if (cancelled) return;
      const list = (data ?? []) as ModuleOption[];
      setModules(list);
      setModuleId(list[0]?.id ?? '');
      setTopics([]);
      setTopicId('');
    };

    void loadModules();
    return () => {
      cancelled = true;
    };
  }, [showSubmitModal, courseId]);

  // Load topics when module changes (only when modal is open).
  useEffect(() => {
    if (!showSubmitModal || !moduleId) return;
    let cancelled = false;

    const loadTopics = async () => {
      const { data } = await supabase
        .from('course_topics')
        .select('id, module_id, topic_number, title')
        .eq('module_id', moduleId)
        .order('topic_number');
      if (cancelled) return;
      const list = (data ?? []) as TopicOption[];
      setTopics(list);
      setTopicId(list[0]?.id ?? '');
    };

    void loadTopics();
    return () => {
      cancelled = true;
    };
  }, [showSubmitModal, moduleId]);

  const refreshSubmissions = () => {
    invalidatePortalCache('submissions:');
    invalidatePortalCache('overview:');
    setRefreshTick((tick) => tick + 1);
  };

  // Fetch all accessible submissions once so status tab counts are always exact.
  useEffect(() => {
    const cacheKey = `submissions:${user.id}`;
    if (refreshTick === 0 && getPortalCache<SubmissionRecord[]>(cacheKey)) {
      return;
    }
    let cancelled = false;

    const load = async () => {
      const token = getCustomToken();
      if (!token) {
        onAuthExpired();
        return;
      }

      try {
        const res = isAdmin
          ? await customAuth('admin.listSubmissions', { token, filter: 'all' })
          : await customAuth('student.listSubmissions', { token });
        const list = res.submissions ?? [];
        setPortalCache(cacheKey, list);
        if (!cancelled) {
          setError('');
          setSubmissions(list);
        }
      } catch (err) {
        if (err instanceof CustomAuthError && err.status === 401) {
          if (!cancelled) onAuthExpired();
          return;
        }
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Unable to load submissions.';
          setError(
            msg.includes('Unknown action')
              ? 'Redeploy supabase/functions/custom-auth and run supabase/migrations/004_submissions.sql to enable file submissions.'
              : msg,
          );
          setSubmissions([]);
        }
      } finally {
        if (!cancelled) setLoadedKey(requestKey);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, onAuthExpired, refreshTick, requestKey, user.id]);

  const counts = useMemo(() => {
    const map = {
      all: submissions.length,
      submitted: 0,
      in_review: 0,
      needs_revision: 0,
      reviewed: 0,
    };
    for (const item of submissions) {
      map[item.status] = (map[item.status] ?? 0) + 1;
    }
    return map;
  }, [submissions]);

  const courseFilterOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of submissions) {
      if (item.course_id && item.courses?.title) {
        map.set(item.course_id, item.courses.title);
      }
    }
    return [...map.entries()].map(([id, title]) => ({ id, title }));
  }, [submissions]);

  const visibleSubmissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((item) => {
      if (filter !== 'all' && item.status !== filter) return false;
      if (courseFilter !== 'all' && item.course_id !== courseFilter) return false;
      if (!q) return true;
      return (
        item.file_name.toLowerCase().includes(q) ||
        (item.users?.full_name ?? '').toLowerCase().includes(q) ||
        (item.users?.email ?? '').toLowerCase().includes(q) ||
        (item.courses?.title ?? '').toLowerCase().includes(q) ||
        (item.course_topics?.title ?? '').toLowerCase().includes(q) ||
        (item.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [courseFilter, filter, searchQuery, submissions]);

  const handleExportCsv = () => {
    if (visibleSubmissions.length === 0) return;
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '');
      return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const headers = [
      'File Name',
      'Type',
      'Size',
      'Status',
      ...(isAdmin ? ['Learner Name', 'Learner Email'] : []),
      'Course',
      'Module',
      'Topic',
      'Learner Note',
      'Mentor Feedback',
      'Uploaded At',
      'Reviewed At',
    ];
    const rows = visibleSubmissions.map((item) => [
      item.file_name,
      (getExt(item.file_name).slice(1) || 'FILE').toUpperCase(),
      formatBytes(item.file_size),
      statusMeta(item.status).label,
      ...(isAdmin ? [item.users?.full_name ?? '', item.users?.email ?? ''] : []),
      item.courses?.title ?? '',
      item.course_modules
        ? `M${String(item.course_modules.module_number).padStart(2, '0')} ${item.course_modules.title}`
        : '',
      item.course_topics?.title ?? '',
      item.notes ?? '',
      item.feedback ?? '',
      new Date(item.created_at).toISOString(),
      item.reviewed_at ? new Date(item.reviewed_at).toISOString() : '',
    ]);
    const csv = [headers, ...rows].map((r) => r.map(escapeCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `submissions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const validateAndPickFile = (picked: File | null) => {
    if (!picked) return;
    setFormError('');
    const ext = getExt(picked.name);
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      setFormError(
        `Unsupported file type "${ext || 'unknown'}". Allowed: ${ACCEPTED_EXTENSIONS.join(', ')}.`,
      );
      return;
    }
    if (picked.size === 0) {
      setFormError('The selected file is empty.');
      return;
    }
    if (picked.size > MAX_BYTES) {
      setFormError(`File is too large (${formatBytes(picked.size)}). Maximum allowed size is 10 MB.`);
      return;
    }
    setFile(picked);
  };

  const openNewSubmission = () => {
    setFormError('');
    setShowSubmitModal(true);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');
    setNotice('');

    if (!courseId) {
      setFormError('Please select a course before submitting.');
      return;
    }
    if (!file) {
      setFormError('Please attach your SQL, Python, notebook, or document file.');
      return;
    }

    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setSubmitting(true);
    try {
      const fileBase64 = await readFileAsBase64(file);
      await customAuth('student.createSubmission', {
        token,
        courseId,
        moduleId: moduleId || null,
        topicId: topicId || null,
        notes: notes.trim(),
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        fileBase64,
      });

      setNotice(`Submitted "${file.name}" successfully.`);
      setFile(null);
      setNotes('');
      setShowSubmitModal(false);
      setFilter('submitted');
      if (fileInputRef.current) fileInputRef.current.value = '';
      refreshSubmissions();
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      const msg = err instanceof Error ? err.message : 'Unable to upload submission.';
      setFormError(
        msg.includes('Unknown action')
          ? 'Redeploy supabase/functions/custom-auth and run supabase/migrations/004_submissions.sql to enable file uploads.'
          : msg,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: SubmissionRecord) => {
    if (!window.confirm(`Remove submission "${item.file_name}"?`)) return;
    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setBusyId(item.id);
    setError('');
    setNotice('');
    try {
      await customAuth('student.deleteSubmission', { token, submissionId: item.id });
      setNotice(`Removed "${item.file_name}".`);
      refreshSubmissions();
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to delete submission.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveReview = async (item: SubmissionRecord) => {
    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setBusyId(item.id);
    setError('');
    setNotice('');
    try {
      await customAuth('admin.reviewSubmission', {
        token,
        submissionId: item.id,
        status: draftStatus[item.id] ?? item.status,
        feedback: draftFeedback[item.id] ?? item.feedback ?? '',
      });
      setNotice(`Review saved for "${item.file_name}".`);
      refreshSubmissions();
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setBusyId(null);
    }
  };

  const saveReviewFromModal = async (
    item: SubmissionRecord,
    nextStatus: SubmissionRecord['status'],
    nextFeedback: string,
  ) => {
    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }
    await customAuth('admin.reviewSubmission', {
      token,
      submissionId: item.id,
      status: nextStatus,
      feedback: nextFeedback,
    });
    setDraftStatus((curr) => ({ ...curr, [item.id]: nextStatus }));
    setDraftFeedback((curr) => ({ ...curr, [item.id]: nextFeedback }));
    refreshSubmissions();
  };

  const tabs: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'submitted', label: 'Submitted', count: counts.submitted },
    { key: 'in_review', label: 'In review', count: counts.in_review },
    { key: 'needs_revision', label: 'Needs revision', count: counts.needs_revision },
    { key: 'reviewed', label: 'Reviewed', count: counts.reviewed },
  ];

  return (
    <div className="portal-content">
      <div className="portal-page-heading">
        <div>
          <h1>Assignments &amp; submissions</h1>
          <p>
            {isAdmin
              ? 'Preview student deliverables, move status through review, and leave feedback.'
              : 'Track your submitted work, mentor reviews, and upload new deliverables.'}
          </p>
        </div>

        <div className="portal-lesson-topbar-actions">
          <button
            type="button"
            className="portal-secondary"
            disabled={loadingList || visibleSubmissions.length === 0}
            onClick={handleExportCsv}
          >
            <IconDownload size={14} /> Export CSV
          </button>
          <button
            type="button"
            className="portal-secondary"
            disabled={loadingList}
            onClick={refreshSubmissions}
          >
            {loadingList ? 'Refreshing…' : 'Refresh'}
          </button>
          <button type="button" className="portal-primary" onClick={openNewSubmission}>
            <IconPlus size={15} />
            New submission
          </button>
        </div>
      </div>

      {error && (
        <div className="v2-form-error portal-banner" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="portal-success-banner" role="status">
          <IconCheck size={14} /> {notice}
        </div>
      )}

      {/* Compact Summary Strip */}
      <div className="sub-summary-grid">
        <div>
          <small>Total</small>
          <strong>{loadingList ? <span className="portal-skel portal-skel-kpi" /> : counts.all}</strong>
        </div>
        <div>
          <small>Submitted</small>
          <strong className="is-amber">
            {loadingList ? <span className="portal-skel portal-skel-kpi" /> : counts.submitted}
          </strong>
        </div>
        <div>
          <small>In review</small>
          <strong className="is-blue">
            {loadingList ? <span className="portal-skel portal-skel-kpi" /> : counts.in_review}
          </strong>
        </div>
        <div>
          <small>Reviewed</small>
          <strong className="is-green">
            {loadingList ? <span className="portal-skel portal-skel-kpi" /> : counts.reviewed}
          </strong>
        </div>
      </div>

      {/* Professional Status Tabs + Search */}
      <div className="sub-toolbar">
        <div className="portal-filter-tabs sub-status-tabs" role="tablist" aria-label="Filter submissions by status">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.key}
              role="tab"
              aria-selected={filter === tab.key}
              className={filter === tab.key ? 'active' : ''}
              onClick={() => setFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <em className="sub-tab-count">{tab.count}</em>
            </button>
          ))}
        </div>

        <div className="sub-toolbar-right">
          {courseFilterOptions.length > 1 && (
            <select
              className="sub-course-select"
              aria-label="Filter by course"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
            >
              <option value="all">All courses</option>
              {courseFilterOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
          <div className="sub-toolbar-search">
            <IconSearch size={14} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isAdmin
                  ? 'Search learner, file, course, or topic…'
                  : 'Search file, course, or topic…'
              }
            />
          </div>
        </div>
      </div>

      {/* Full-Width Submissions Panel */}
      <section className="portal-panel sub-list-card">
        <div className="portal-panel-heading">
          <div className="portal-curriculum-title">
            <h2>
              {filter === 'all'
                ? isAdmin
                  ? 'All learner deliverables'
                  : 'All submissions'
                : tabs.find((t) => t.key === filter)?.label}
            </h2>
            <small>
              {isAdmin
                ? 'Click View to inspect code inline or run .sql files directly in SQL Studio.'
                : 'Click View to preview your uploaded file or download a copy anytime.'}
            </small>
          </div>
          <div className="sub-panel-actions">
            <div className="sub-view-toggle" role="group" aria-label="View layout">
              <button
                type="button"
                className={viewMode === 'table' ? 'is-active' : ''}
                onClick={() => setViewMode('table')}
              >
                Table
              </button>
              <button
                type="button"
                className={viewMode === 'cards' ? 'is-active' : ''}
                onClick={() => setViewMode('cards')}
              >
                Cards
              </button>
            </div>
            <span className="portal-count-pill">
              {loadingList
                ? 'Loading…'
                : `${visibleSubmissions.length} file${visibleSubmissions.length === 1 ? '' : 's'}`}
            </span>
          </div>
        </div>

        {loadingList ? (
          <PortalListSkeleton rows={3} label="Loading submissions…" />
        ) : visibleSubmissions.length === 0 ? (
          <div className="sub-empty">
            <span className="portal-resource-empty-icon">
              <IconFileText size={16} />
            </span>
            <strong>
              {searchQuery.trim()
                ? 'No matching submissions'
                : filter === 'all'
                  ? 'No submissions yet'
                  : `No ${tabs.find((t) => t.key === filter)?.label.toLowerCase()} submissions`}
            </strong>
            <small>
              {searchQuery.trim()
                ? 'Try clearing your search filter.'
                : filter === 'all'
                  ? 'Click "New submission" to upload your .sql, .py, notebook, or document file.'
                  : 'Switch tabs to view submissions in other stages.'}
            </small>
            {filter === 'all' && !searchQuery.trim() && (
              <button
                type="button"
                className="portal-primary portal-btn-sm"
                onClick={openNewSubmission}
                style={{ marginTop: 6 }}
              >
                <IconPlus size={13} /> New submission
              </button>
            )}
          </div>
        ) : (
          <>
            {viewMode === 'table' && (
              <div className="sub-table-wrap">
                <table className="sub-table">
                  <thead>
                    <tr>
                      <th>File</th>
                      <th>Course &amp; topic</th>
                      {isAdmin && <th>Learner</th>}
                      <th>Status</th>
                      <th>Uploaded</th>
                      <th className="is-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSubmissions.map((item) => {
                      const meta = statusMeta(item.status);
                      const extLabel = (getExt(item.file_name).slice(1) || 'FILE').toUpperCase();
                      const isBusy = busyId === item.id;
                      const modLabel = item.course_modules
                        ? `M${String(item.course_modules.module_number).padStart(2, '0')}`
                        : '';
                      return (
                        <tr key={item.id}>
                          <td>
                            <div className="sub-table-file">
                              <span className="sub-file-badge">{extLabel}</span>
                              <div className="sub-table-file-copy">
                                <strong>{item.file_name}</strong>
                                <small>
                                  {formatBytes(item.file_size)}
                                  {item.notes ? ` · ${item.notes}` : ''}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="sub-table-course">
                              <strong>{item.courses?.title ?? 'Course'}</strong>
                              <small>
                                {[modLabel, item.course_topics?.title].filter(Boolean).join(' · ') ||
                                  'General submission'}
                              </small>
                            </div>
                          </td>
                          {isAdmin && (
                            <td>
                              <div className="sub-table-course">
                                <strong>{item.users?.full_name || 'Learner'}</strong>
                                <small>{item.users?.email ?? ''}</small>
                              </div>
                            </td>
                          )}
                          <td>
                            <div className="sub-table-status">
                              <span className={`portal-chip ${meta.cls}`}>{meta.label}</span>
                              {item.feedback && (
                                <small title={item.feedback}>Feedback added</small>
                              )}
                            </div>
                          </td>
                          <td>
                            <div className="sub-table-date">
                              <span>{new Date(item.created_at).toLocaleDateString()}</span>
                              <small>
                                {new Date(item.created_at).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </small>
                            </div>
                          </td>
                          <td className="is-right">
                            <div className="sub-table-actions">
                              <button
                                type="button"
                                className="portal-primary portal-btn-sm"
                                onClick={() => setPreviewItem(item)}
                              >
                                <IconEye size={13} /> View
                              </button>
                              {item.download_url && (
                                <a
                                  className="portal-secondary portal-btn-sm"
                                  href={item.download_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Download file"
                                  aria-label={`Download ${item.file_name}`}
                                >
                                  <IconDownload size={13} />
                                </a>
                              )}
                              {!isAdmin && item.status === 'submitted' && (
                                <button
                                  type="button"
                                  className="portal-modal-close"
                                  title="Delete submission"
                                  aria-label={`Delete ${item.file_name}`}
                                  disabled={isBusy}
                                  onClick={() => void handleDelete(item)}
                                >
                                  <IconTrash size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className={`sub-items ${viewMode === 'table' ? 'is-mobile-only' : ''}`}>
            {visibleSubmissions.map((item) => {
              const meta = statusMeta(item.status);
              const extLabel = (getExt(item.file_name).slice(1) || 'FILE').toUpperCase();
              const isBusy = busyId === item.id;
              const currentDraftStatus = draftStatus[item.id] ?? item.status;
              const currentDraftFeedback = draftFeedback[item.id] ?? item.feedback ?? '';

              return (
                <article className="sub-item" key={item.id}>
                  <div className="sub-item-top">
                    <div className="sub-file-badge">{extLabel}</div>
                    <div className="sub-item-main">
                      <div className="sub-item-title-row">
                        <strong>{item.file_name}</strong>
                        <span className={`portal-chip ${meta.cls}`}>{meta.label}</span>
                      </div>
                      <small className="sub-item-meta">
                        {isAdmin && item.users?.email && (
                          <>
                            <b>{item.users.full_name || item.users.email}</b> ·{' '}
                          </>
                        )}
                        {item.courses?.title ?? 'Course'}
                        {item.course_modules
                          ? ` · M${String(item.course_modules.module_number).padStart(2, '0')}`
                          : ''}
                        {item.course_topics ? ` · ${item.course_topics.title}` : ''}
                      </small>
                      <small className="sub-item-meta">
                        {formatBytes(item.file_size)} · Uploaded{' '}
                        {new Date(item.created_at).toLocaleString()}
                      </small>
                    </div>
                    <div className="sub-item-actions">
                      <button
                        type="button"
                        className="portal-primary portal-btn-sm"
                        onClick={() => setPreviewItem(item)}
                      >
                        <IconEye size={13} /> View
                      </button>
                      {item.download_url && (
                        <a
                          className="portal-secondary portal-btn-sm"
                          href={item.download_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <IconDownload size={13} /> Download
                        </a>
                      )}
                      {!isAdmin && item.status === 'submitted' && (
                        <button
                          type="button"
                          className="portal-modal-close"
                          title="Delete submission"
                          aria-label={`Delete ${item.file_name}`}
                          disabled={isBusy}
                          onClick={() => void handleDelete(item)}
                        >
                          <IconTrash size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {item.notes && (
                    <p className="sub-notes">
                      <span>Learner note:</span> {item.notes}
                    </p>
                  )}

                  {!isAdmin && item.feedback && (
                    <div className="sub-feedback">
                      <strong>Mentor feedback</strong>
                      <p>{item.feedback}</p>
                    </div>
                  )}

                  {isAdmin && (
                    <div className="sub-review-box">
                      <select
                        value={currentDraftStatus}
                        onChange={(e) =>
                          setDraftStatus((curr) => ({
                            ...curr,
                            [item.id]: e.target.value as SubmissionRecord['status'],
                          }))
                        }
                        aria-label={`Review status for ${item.file_name}`}
                      >
                        <option value="submitted">Submitted</option>
                        <option value="in_review">In review</option>
                        <option value="needs_revision">Needs revision</option>
                        <option value="reviewed">Reviewed</option>
                      </select>
                      <input
                        type="text"
                        value={currentDraftFeedback}
                        onChange={(e) =>
                          setDraftFeedback((curr) => ({
                            ...curr,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="Write mentor feedback for the learner…"
                      />
                      <button
                        type="button"
                        className="portal-primary portal-btn-sm"
                        disabled={isBusy}
                        onClick={() => void handleSaveReview(item)}
                      >
                        {isBusy ? 'Saving…' : 'Save review'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
            </div>
          </>
        )}
      </section>

      {/* New Submission Modal */}
      {showSubmitModal && (
        <div
          className="portal-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-submission-title"
          onClick={() => setShowSubmitModal(false)}
        >
          <div className="portal-modal is-compact" onClick={(e) => e.stopPropagation()}>
            <div className="portal-modal-head">
              <div>
                <h2 id="new-submission-title">Submit assignment</h2>
                <p>Choose your course topic and upload your completed file.</p>
              </div>
              <button
                type="button"
                className="portal-modal-close"
                aria-label="Close submission form"
                onClick={() => setShowSubmitModal(false)}
              >
                <IconClose size={16} />
              </button>
            </div>

            <form className="portal-modal-body" onSubmit={handleSubmit}>
              {formError && (
                <div className="v2-form-error" role="alert">
                  {formError}
                </div>
              )}

              <label className="portal-field">
                <span>Course *</span>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  required
                >
                  {courses.length === 0 && <option value="">Loading courses…</option>}
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="portal-field">
                <span>Module</span>
                <select
                  value={moduleId}
                  onChange={(e) => setModuleId(e.target.value)}
                  disabled={modules.length === 0}
                >
                  {modules.length === 0 ? (
                    <option value="">No modules available</option>
                  ) : (
                    modules.map((mod) => (
                      <option key={mod.id} value={mod.id}>
                        {String(mod.module_number).padStart(2, '0')} · {mod.title}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label className="portal-field">
                <span>Topic</span>
                <select
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  disabled={topics.length === 0}
                >
                  {topics.length === 0 ? (
                    <option value="">General module submission</option>
                  ) : (
                    topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {String(topic.topic_number).padStart(2, '0')} · {topic.title}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <div className="portal-field">
                <span>Upload file *</span>
                <div
                  className={`sub-dropzone ${isDragging ? 'is-dragging' : ''} ${file ? 'has-file' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    validateAndPickFile(e.dataTransfer.files?.[0] ?? null);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_EXTENSIONS.join(',')}
                    className="sub-file-input"
                    onChange={(e) => validateAndPickFile(e.target.files?.[0] ?? null)}
                  />
                  {file ? (
                    <div className="sub-picked-file" onClick={(e) => e.stopPropagation()}>
                      <span className="sub-file-badge">
                        {(getExt(file.name).slice(1) || 'FILE').toUpperCase()}
                      </span>
                      <div className="sub-picked-copy">
                        <b>{file.name}</b>
                        <small>{formatBytes(file.size)}</small>
                      </div>
                      <button
                        type="button"
                        className="portal-modal-close"
                        aria-label="Remove selected file"
                        onClick={() => {
                          setFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                      >
                        <IconClose size={14} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="sub-dropzone-icon">
                        <IconUpload size={18} />
                      </span>
                      <strong>Click to choose a file or drag &amp; drop</strong>
                      <small>
                        .sql, .py, .ipynb, .doc, .docx, .pdf, .csv, .xlsx, .md, .zip · Max 10 MB
                      </small>
                    </>
                  )}
                </div>
              </div>

              <label className="portal-field">
                <span>Notes for your mentor (optional)</span>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share your approach, edge cases handled, or any questions."
                />
              </label>

              <div className="portal-modal-foot">
                <span />
                <div className="portal-modal-foot-right">
                  <button
                    type="button"
                    className="portal-secondary"
                    onClick={() => setShowSubmitModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="portal-primary"
                    disabled={submitting || !courseId}
                  >
                    <IconUpload size={14} />
                    {submitting ? 'Uploading…' : 'Submit assignment'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewItem && (
        <SubmissionPreviewModal
          submission={previewItem}
          isAdmin={isAdmin}
          onClose={() => setPreviewItem(null)}
          onOpenInSqlStudio={onOpenInSqlStudio}
          onSaveReview={isAdmin ? saveReviewFromModal : undefined}
        />
      )}
    </div>
  );
}
