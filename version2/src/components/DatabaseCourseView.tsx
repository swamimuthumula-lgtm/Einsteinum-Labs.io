import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import {
  customAuth,
  CustomAuthError,
  getCustomToken,
  type CustomUser,
  type StudentEnrollment,
} from '../lib/customAuth';
import { CurriculumVideo, type CurriculumVideoTopic } from './CurriculumVideo';
import { ModuleEditorModal, TopicEditorModal } from './TopicEditorModal';
import {
  IconArrowLeft,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconClock,
  IconLayers,
  IconPlay,
  IconPlus,
} from './PortalIcons';

type CourseRow = {
  id: string;
  slug: string;
  title: string;
  level: string | null;
  duration: string | null;
  overview: string | null;
};

type ModuleRow = {
  id: string;
  course_id: string;
  module_number: number;
  title: string;
  duration: string | null;
  description: string | null;
  project_headline: string | null;
};

type TopicRow = CurriculumVideoTopic & {
  module_id: string;
  topic_number: number;
};

type DatabaseCourseViewProps = {
  user: CustomUser;
  onAuthExpired: () => void;
  onSidebarChange?: (content: ReactNode) => void;
};

export function DatabaseCourseView({
  user,
  onAuthExpired,
  onSidebarChange,
}: DatabaseCourseViewProps) {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [topicsByModule, setTopicsByModule] = useState<Record<string, TopicRow[]>>({});
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);
  const [sidebarOpenModules, setSidebarOpenModules] = useState<Set<string>>(new Set());
  const [selectedTopic, setSelectedTopic] = useState<TopicRow | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingContent, setLoadingContent] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [progressMessage, setProgressMessage] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [topicModal, setTopicModal] = useState<{
    mode: 'create' | 'edit';
    moduleId: string;
    topic?: TopicRow | null;
  } | null>(null);
  const [showModuleModal, setShowModuleModal] = useState(false);

  const pendingTopicIdRef = useRef<string | null>(null);
  const pendingModuleIdRef = useRef<string | null>(null);
  const isAdmin = user.role === 'admin';

  useEffect(() => {
    let cancelled = false;

    const loadCatalog = async () => {
      setLoadingCourses(true);
      setError('');
      setNotice('');

      try {
        const token = getCustomToken();
        let activeEnrollments: StudentEnrollment[] = [];

        if (token && user.role !== 'admin') {
          try {
            const res = await customAuth('student.listEnrollments', { token });
            activeEnrollments = res.enrollments ?? [];
          } catch (err) {
            if (err instanceof CustomAuthError && err.status === 401) {
              if (!cancelled) onAuthExpired();
              return;
            }
            if (!cancelled) {
              setNotice('Enrollment tracking is not active yet — showing the published catalog.');
            }
          }
        }

        const { data: allCourses, error: coursesError } = await supabase
          .from('courses')
          .select('id,slug,title,level,duration,overview')
          .order('title');

        if (coursesError) throw coursesError;

        const catalog = (allCourses ?? []) as CourseRow[];
        const enrolledIds = new Set(activeEnrollments.map((e) => e.course_id));
        const visibleCourses =
          user.role === 'admin' || activeEnrollments.length === 0
            ? catalog
            : catalog.filter((course) => enrolledIds.has(course.id));

        if (!cancelled) {
          setEnrollments(activeEnrollments);
          setCourses(visibleCourses);
          const defaultCourse =
            visibleCourses.find((c) => c.slug === 'snowflake') ?? visibleCourses[0];
          setSelectedCourseId(defaultCourse?.id ?? '');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load courses.');
        }
      } finally {
        if (!cancelled) setLoadingCourses(false);
      }
    };

    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, [onAuthExpired, user.role]);

  useEffect(() => {
    if (!selectedCourseId) return;
    let cancelled = false;

    const loadCourseContent = async () => {
      setLoadingContent(true);
      setError('');
      setSelectedTopic(null);
      setProgressMessage('');

      try {
        const { data: modData, error: modError } = await supabase
          .from('course_modules')
          .select('id,course_id,module_number,title,duration,description,project_headline')
          .eq('course_id', selectedCourseId)
          .order('module_number');

        if (modError) throw modError;
        const courseModules = (modData ?? []) as ModuleRow[];

        const grouped: Record<string, TopicRow[]> = {};
        if (courseModules.length > 0) {
          const moduleIds = courseModules.map((m) => m.id);
          const { data: topicData, error: topicError } = await supabase
            .from('course_topics')
            .select('*')
            .in('module_id', moduleIds)
            .order('topic_number');

          if (topicError) throw topicError;
          for (const topic of (topicData ?? []) as TopicRow[]) {
            if (!grouped[topic.module_id]) grouped[topic.module_id] = [];
            grouped[topic.module_id].push(topic);
          }
        }

        const enrollment = enrollments.find((e) => e.course_id === selectedCourseId);
        const token = getCustomToken();
        const done = new Set<string>();
        if (enrollment && token) {
          try {
            const res = await customAuth('student.listProgress', {
              token,
              enrollmentId: enrollment.id,
            });
            if (Array.isArray(res.progress)) {
              for (const row of res.progress) {
                if (row.completed_at) done.add(row.topic_id);
              }
            }
          } catch {
            // Non-blocking until student.listProgress is deployed.
          }
        }

        if (!cancelled) {
          setModules(courseModules);
          setTopicsByModule(grouped);

          const nextModId = pendingModuleIdRef.current;
          pendingModuleIdRef.current = null;

          const nextTopicId = pendingTopicIdRef.current;
          pendingTopicIdRef.current = null;

          if (nextTopicId) {
            const allTopics = Object.values(grouped).flat();
            const matched = allTopics.find((t) => t.id === nextTopicId) ?? null;
            setSelectedTopic(matched);
            if (matched) {
              setExpandedModuleId(matched.module_id);
              setSidebarOpenModules((current) => {
                const copy = new Set(current);
                copy.add(matched.module_id);
                return copy;
              });
            }
          } else {
            const fallbackModId =
              (nextModId && courseModules.some((m) => m.id === nextModId) ? nextModId : null) ??
              courseModules[0]?.id ??
              null;
            setExpandedModuleId(fallbackModId);
            setSidebarOpenModules(new Set(fallbackModId ? [fallbackModId] : []));
          }

          setCompletedIds(done);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load course modules.');
        }
      } finally {
        if (!cancelled) setLoadingContent(false);
      }
    };

    void loadCourseContent();
    return () => {
      cancelled = true;
    };
  }, [enrollments, reloadTick, selectedCourseId]);

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) ?? null;
  const activeEnrollment = enrollments.find((e) => e.course_id === selectedCourseId) ?? null;

  const flatTopics = useMemo(
    () => modules.flatMap((mod) => topicsByModule[mod.id] ?? []),
    [modules, topicsByModule],
  );

  const openTopic = useCallback((topic: TopicRow) => {
    setSelectedTopic(topic);
    setProgressMessage('');
    setSidebarOpenModules((current) => {
      if (current.has(topic.module_id)) return current;
      const next = new Set(current);
      next.add(topic.module_id);
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selectTopicById = useCallback(
    (topicId: string) => {
      const found = flatTopics.find((t) => t.id === topicId);
      if (found) openTopic(found);
    },
    [flatTopics, openTopic],
  );

  const toggleSidebarModule = useCallback((moduleId: string) => {
    setSidebarOpenModules((current) => {
      const next = new Set(current);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  }, []);

  // Show the full course curriculum in the left sidebar whenever a topic is open.
  useEffect(() => {
    if (!onSidebarChange) return;
    if (!selectedTopic || !selectedCourse) {
      onSidebarChange(null);
      return;
    }

    const total = flatTopics.length;
    const completed = flatTopics.filter((t) => completedIds.has(t.id)).length;

    onSidebarChange(
      <div className="portal-course-sidebar">
        <button
          type="button"
          className="portal-course-sidebar-back"
          onClick={() => setSelectedTopic(null)}
        >
          <IconArrowLeft size={14} />
          <span>All courses</span>
        </button>

        <div className="portal-course-sidebar-head">
          <strong>{selectedCourse.title}</strong>
          <small>
            {modules.length} module{modules.length === 1 ? '' : 's'} · {total} topic
            {total === 1 ? '' : 's'}
            {activeEnrollment ? ` · ${completed}/${total} done` : ''}
          </small>
        </div>

        <div className="portal-course-sidebar-scroll" aria-label="Course topics">
          {modules.map((mod) => {
            const isOpen = sidebarOpenModules.has(mod.id);
            const modTopics = topicsByModule[mod.id] ?? [];
            return (
              <div className={`portal-cs-module ${isOpen ? 'open' : ''}`} key={mod.id}>
                <button
                  type="button"
                  className="portal-cs-module-btn"
                  aria-expanded={isOpen}
                  title={mod.title}
                  onClick={() => toggleSidebarModule(mod.id)}
                >
                  <span className="portal-cs-mod-num">
                    {String(mod.module_number).padStart(2, '0')}
                  </span>
                  <span className="portal-cs-mod-title">{mod.title}</span>
                  <span className="portal-cs-mod-chevron">
                    <IconChevronDown size={14} />
                  </span>
                </button>

                {isOpen && modTopics.length > 0 && (
                  <div className="portal-cs-topic-list">
                    {modTopics.map((topic) => {
                      const isActive = topic.id === selectedTopic.id;
                      const isDone = completedIds.has(topic.id);
                      return (
                        <button
                          type="button"
                          key={topic.id}
                          className={`portal-cs-topic ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                          onClick={() => openTopic(topic)}
                          aria-current={isActive ? 'page' : undefined}
                        >
                          <span className="portal-cs-topic-icon">
                            {isDone ? <IconCheck size={10} /> : <IconPlay size={9} />}
                          </span>
                          <span>{topic.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>,
    );
  }, [
    activeEnrollment,
    completedIds,
    flatTopics,
    modules,
    onSidebarChange,
    openTopic,
    selectedCourse,
    selectedTopic,
    sidebarOpenModules,
    toggleSidebarModule,
    topicsByModule,
  ]);

  useEffect(() => {
    return () => {
      onSidebarChange?.(null);
    };
  }, [onSidebarChange]);

  const toggleTopicComplete = useCallback(async () => {
    if (!selectedTopic) return;
    if (!activeEnrollment) {
      setProgressMessage('Progress saving requires an active course enrollment.');
      return;
    }
    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    const nextCompleted = !completedIds.has(selectedTopic.id);
    setSavingProgress(true);
    setProgressMessage('');
    try {
      await customAuth('student.updateProgress', {
        token,
        enrollmentId: activeEnrollment.id,
        topicId: selectedTopic.id,
        completed: nextCompleted,
      });
      setCompletedIds((current) => {
        const next = new Set(current);
        if (nextCompleted) next.add(selectedTopic.id);
        else next.delete(selectedTopic.id);
        return next;
      });
      setProgressMessage(nextCompleted ? 'Topic marked complete.' : 'Topic marked incomplete.');
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setProgressMessage(err instanceof Error ? err.message : 'Unable to save progress.');
    } finally {
      setSavingProgress(false);
    }
  }, [activeEnrollment, completedIds, onAuthExpired, selectedTopic]);

  if (selectedTopic && selectedCourse) {
    const parentModule = modules.find((m) => m.id === selectedTopic.module_id);
    const currentIndex = flatTopics.findIndex((t) => t.id === selectedTopic.id);
    const prevTopic = currentIndex > 0 ? flatTopics[currentIndex - 1] : null;
    const nextTopic =
      currentIndex >= 0 && currentIndex < flatTopics.length - 1
        ? flatTopics[currentIndex + 1]
        : null;

    return (
      <>
        <CurriculumVideo
          courseTitle={selectedCourse.title}
          moduleTitle={parentModule?.title}
          moduleNumber={parentModule?.module_number}
          topic={selectedTopic}
          prevTopic={prevTopic}
          nextTopic={nextTopic}
          completed={completedIds.has(selectedTopic.id)}
          saving={savingProgress}
          progressMessage={progressMessage}
          onSelectTopic={selectTopicById}
          onToggleComplete={activeEnrollment ? () => void toggleTopicComplete() : undefined}
          onEditTopic={
            isAdmin
              ? () =>
                  setTopicModal({
                    mode: 'edit',
                    moduleId: selectedTopic.module_id,
                    topic: selectedTopic,
                  })
              : undefined
          }
          onBack={() => setSelectedTopic(null)}
        />
        {topicModal && (
          <TopicEditorModal
            mode={topicModal.mode}
            modules={modules}
            defaultModuleId={topicModal.moduleId}
            initialTopic={topicModal.topic}
            onClose={() => setTopicModal(null)}
            onAuthExpired={onAuthExpired}
            onSaved={(savedId) => {
              setTopicModal(null);
              pendingTopicIdRef.current = savedId || selectedTopic.id;
              setProgressMessage('Topic saved successfully.');
              setReloadTick((t) => t + 1);
            }}
            onDeleted={() => {
              setTopicModal(null);
              setSelectedTopic(null);
              setReloadTick((t) => t + 1);
            }}
          />
        )}
      </>
    );
  }

  const totalTopics = flatTopics.length;
  const completedCount = flatTopics.filter((topic) => completedIds.has(topic.id)).length;
  const progressPct = totalTopics > 0 ? Math.round((completedCount / totalTopics) * 100) : 0;

  return (
    <div className="portal-content">
      <div className="portal-page-heading">
        <div>
          <h1>Courses &amp; curriculum</h1>
          <p>
            Select a learning path to explore its modules, topic summaries, and hands-on lab guides.
          </p>
        </div>
      </div>

      {error && (
        <div className="v2-form-error portal-banner" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="portal-warning-banner" role="status">
          {notice}
        </div>
      )}

      {loadingCourses ? (
        <section className="portal-panel">
          <p className="portal-muted">Loading courses…</p>
        </section>
      ) : courses.length === 0 ? (
        <section className="portal-panel">
          <h2>No courses available yet</h2>
          <p>
            Your account does not have any active course enrollments yet. Contact an administrator
            to assign your learning track.
          </p>
        </section>
      ) : (
        <>
          <div className="portal-course-picker">
            {courses.map((course, index) => {
              const active = course.id === selectedCourseId;
              return (
                <button
                  type="button"
                  key={course.id}
                  className={active ? 'active' : ''}
                  onClick={() => setSelectedCourseId(course.id)}
                >
                  <div className="portal-picker-top">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    {active && (
                      <em className="portal-picker-status" style={{ fontStyle: 'normal' }}>
                        <IconCheck size={11} /> Selected
                      </em>
                    )}
                  </div>
                  <strong>{course.title}</strong>
                  <small>
                    {course.level ?? 'All levels'}
                    {course.duration ? ` · ${course.duration}` : ''}
                  </small>
                </button>
              );
            })}
          </div>

          {selectedCourse && (
            <section className="portal-selected-course">
              <div>
                <h2>{selectedCourse.title}</h2>
                <p>{selectedCourse.overview || 'Course overview coming soon.'}</p>
                <div className="portal-selected-meta">
                  <span>
                    <IconLayers size={14} />
                    {modules.length} module{modules.length === 1 ? '' : 's'}
                  </span>
                  <span>
                    <IconPlay size={13} />
                    {totalTopics} topic{totalTopics === 1 ? '' : 's'}
                  </span>
                  {selectedCourse.duration && (
                    <span>
                      <IconClock size={14} />
                      {selectedCourse.duration}
                    </span>
                  )}
                </div>
              </div>

              {activeEnrollment && (
                <div className="portal-course-progress-box">
                  <div className="portal-course-progress-top">
                    <span>
                      {completedCount} / {totalTopics} completed
                    </span>
                    <b>{progressPct}%</b>
                  </div>
                  <div className="portal-course-progress-bar">
                    <i style={{ width: `${progressPct}%` }} />
                  </div>
                </div>
              )}
            </section>
          )}

          <section className="portal-panel portal-curriculum-card">
            <div className="portal-panel-heading">
              <div className="portal-curriculum-title">
                <h2>Modules &amp; topics</h2>
                <small>Expand a module to open its lessons and hands-on lab notes.</small>
              </div>
              <div className="portal-curriculum-head-actions">
                <span className="portal-count-pill">
                  {loadingContent
                    ? 'Loading…'
                    : `${modules.length} module${modules.length === 1 ? '' : 's'} · ${totalTopics} topic${totalTopics === 1 ? '' : 's'}`}
                </span>
                {isAdmin && selectedCourse && (
                  <button
                    type="button"
                    className="portal-primary portal-btn-sm"
                    onClick={() => setShowModuleModal(true)}
                  >
                    <IconPlus size={13} /> Add module
                  </button>
                )}
              </div>
            </div>

            {loadingContent ? (
              <p className="portal-empty-note">Loading modules and topics…</p>
            ) : modules.length === 0 ? (
              <p className="portal-empty-note">
                No modules are seeded for this course yet. Run <code>supabase/seed_courses.sql</code>{' '}
                to populate all 24 modules and 105 topics.
              </p>
            ) : (
              <div className="portal-module-stack">
                {modules.map((mod) => {
                  const open = expandedModuleId === mod.id;
                  const modTopics = topicsByModule[mod.id] ?? [];
                  return (
                    <div className={`portal-module ${open ? 'open' : ''}`} key={mod.id}>
                      <button
                        type="button"
                        className="portal-module-trigger"
                        aria-expanded={open}
                        onClick={() => setExpandedModuleId(open ? null : mod.id)}
                      >
                        <span className="portal-module-index">
                          {String(mod.module_number).padStart(2, '0')}
                        </span>
                        <span className="portal-module-copy">
                          <b>{mod.title}</b>
                          <small>{mod.description || mod.duration || 'Module details'}</small>
                        </span>
                        <span className="portal-module-right">
                          <span className="portal-count-pill">
                            {modTopics.length} topic{modTopics.length === 1 ? '' : 's'}
                          </span>
                          <span className="portal-module-chevron">
                            <IconChevronDown size={16} />
                          </span>
                        </span>
                      </button>

                      {open && (
                        <div className="portal-topic-list">
                          {modTopics.length === 0 ? (
                            <p className="portal-muted">No topics published for this module yet.</p>
                          ) : (
                            modTopics.map((topic) => {
                              const done = completedIds.has(topic.id);
                              return (
                                <button
                                  type="button"
                                  className={`portal-topic-row ${done ? 'is-done' : ''}`}
                                  key={topic.id}
                                  onClick={() => openTopic(topic)}
                                >
                                  <span className="portal-topic-icon">
                                    {done ? <IconCheck size={14} /> : <IconPlay size={13} />}
                                  </span>
                                  <span className="portal-topic-text">
                                    <b>{topic.title}</b>
                                    {topic.duration && (
                                      <span className="portal-topic-meta-line">
                                        <span className="portal-topic-duration-chip">
                                          <IconClock size={11} />
                                          {topic.duration}
                                        </span>
                                      </span>
                                    )}
                                    <span className="portal-topic-summary">
                                      {topic.summary || 'Open lesson details'}
                                    </span>
                                  </span>
                                  <span className="portal-topic-cta">
                                    Open lesson <IconChevronRight size={14} />
                                  </span>
                                </button>
                              );
                            })
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              className="portal-topic-add-row"
                              onClick={() =>
                                setTopicModal({ mode: 'create', moduleId: mod.id, topic: null })
                              }
                            >
                              <IconPlus size={14} /> Add topic to Module{' '}
                              {String(mod.module_number).padStart(2, '0')}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {topicModal && (
            <TopicEditorModal
              mode={topicModal.mode}
              modules={modules}
              defaultModuleId={topicModal.moduleId}
              initialTopic={topicModal.topic}
              onClose={() => setTopicModal(null)}
              onAuthExpired={onAuthExpired}
              onSaved={(savedId) => {
                setTopicModal(null);
                pendingTopicIdRef.current = savedId || null;
                setReloadTick((t) => t + 1);
              }}
              onDeleted={() => {
                setTopicModal(null);
                setSelectedTopic(null);
                setReloadTick((t) => t + 1);
              }}
            />
          )}

          {showModuleModal && selectedCourse && (
            <ModuleEditorModal
              courseId={selectedCourse.id}
              courseTitle={selectedCourse.title}
              onClose={() => setShowModuleModal(false)}
              onAuthExpired={onAuthExpired}
              onSaved={(savedModId) => {
                setShowModuleModal(false);
                pendingModuleIdRef.current = savedModId || null;
                setReloadTick((t) => t + 1);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
