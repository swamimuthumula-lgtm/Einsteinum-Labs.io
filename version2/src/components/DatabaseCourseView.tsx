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
import { CourseEditorModal, ModuleEditorModal, TopicEditorModal } from './TopicEditorModal';
import { PortalCourseSkeleton, PortalListSkeleton } from './PortalSkeleton';
import {
  getPortalCache,
  invalidatePortalCache,
  setPortalCache,
  type CachedCourseCatalog,
} from '../lib/portalCache';
import {
  IconArrowLeft,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconClock,
  IconEdit,
  IconFileText,
  IconLayers,
  IconPlay,
  IconPlus,
  IconSearch,
  IconTerminal,
} from './PortalIcons';

type CourseRow = {
  id: string;
  slug: string;
  title: string;
  level: string | null;
  duration: string | null;
  tagline: string | null;
  overview: string | null;
  prerequisites: string | null;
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
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
};

function countTopicResources(topic: CurriculumVideoTopic): number {
  const raw = Array.isArray(topic.resources)
    ? topic.resources
    : Array.isArray(topic.content?.resources)
      ? topic.content.resources
      : [];
  return raw.filter((r) => r && typeof r.url === 'string' && /^https?:\/\//i.test(r.url)).length;
}

export function DatabaseCourseView({
  user,
  onAuthExpired,
  onSidebarChange,
  focusMode = false,
  onToggleFocusMode,
}: DatabaseCourseViewProps) {
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [topicsByModule, setTopicsByModule] = useState<Record<string, TopicRow[]>>({});
  const [openModuleIds, setOpenModuleIds] = useState<Set<string>>(new Set());
  const [sidebarOpenModules, setSidebarOpenModules] = useState<Set<string>>(new Set());
  const [selectedTopic, setSelectedTopic] = useState<TopicRow | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingContent, setLoadingContent] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [progressMessage, setProgressMessage] = useState('');
  const [catalogTick, setCatalogTick] = useState(0);
  const [reloadTick, setReloadTick] = useState(0);

  const [topicModal, setTopicModal] = useState<{
    mode: 'create' | 'edit';
    moduleId: string;
    topic?: TopicRow | null;
  } | null>(null);
  const [moduleModal, setModuleModal] = useState<{
    mode: 'create' | 'edit';
    module?: ModuleRow | null;
  } | null>(null);
  const [showCourseModal, setShowCourseModal] = useState(false);

  const pendingTopicIdRef = useRef<string | null>(null);
  const pendingModuleIdRef = useRef<string | null>(null);
  const isAdmin = user.role === 'admin';

  useEffect(() => {
    let cancelled = false;

    const loadCatalog = async () => {
      const cachedCatalog = catalogTick === 0 ? getPortalCache<CachedCourseCatalog>('courses') : null;
      const cachedEnrollments =
        catalogTick === 0 && user.role !== 'admin'
          ? getPortalCache<StudentEnrollment[]>(`enrollments:${user.id}`)
          : [];

      if (cachedCatalog && (user.role === 'admin' || cachedEnrollments !== null)) {
        const activeEnrollments = cachedEnrollments ?? [];
        const enrolledIds = new Set(activeEnrollments.map((e) => e.course_id));
        const visibleCourses =
          user.role === 'admin'
            ? (cachedCatalog as CourseRow[])
            : activeEnrollments.length > 0
              ? (cachedCatalog as CourseRow[]).filter((course) => enrolledIds.has(course.id))
              : (() => {
                  const list = cachedCatalog as CourseRow[];
                  const def = list.find((c) => c.slug === 'snowflake') ?? list[0];
                  return def ? [def] : [];
                })();
        setEnrollments(activeEnrollments);
        setCourses(visibleCourses);
        setSelectedCourseId((current) => {
          if (current && visibleCourses.some((c) => c.id === current)) return current;
          const defaultCourse =
            visibleCourses.find((c) => c.slug === 'snowflake') ?? visibleCourses[0];
          return defaultCourse?.id ?? '';
        });
        setLoadingCourses(false);
        return;
      }

      setLoadingCourses(true);
      setError('');
      setNotice('');

      try {
        const token = getCustomToken();
        const enrollmentPromise: Promise<StudentEnrollment[]> =
          token && user.role !== 'admin'
            ? customAuth('student.listEnrollments', { token })
                .then((res) => {
                  const list = res.enrollments ?? [];
                  setPortalCache(`enrollments:${user.id}`, list);
                  return list;
                })
                .catch((err) => {
                  if (err instanceof CustomAuthError && err.status === 401) {
                    throw err;
                  }
                  if (!cancelled) {
                    setNotice('Enrollment tracking is not active yet — showing the published catalog.');
                  }
                  return [];
                })
            : Promise.resolve([]);

        const coursesPromise = supabase
          .from('courses')
          .select('id,slug,title,level,duration,tagline,overview,prerequisites')
          .order('title');

        const [activeEnrollments, coursesRes] = await Promise.all([
          enrollmentPromise,
          coursesPromise,
        ]);

        if (coursesRes.error) throw coursesRes.error;

        const catalog = (coursesRes.data ?? []) as CourseRow[];
        setPortalCache('courses', catalog);
        const enrolledIds = new Set(activeEnrollments.map((e) => e.course_id));
        const visibleCourses =
          user.role === 'admin'
            ? catalog
            : activeEnrollments.length > 0
              ? catalog.filter((course) => enrolledIds.has(course.id))
              : (() => {
                  const def = catalog.find((c) => c.slug === 'snowflake') ?? catalog[0];
                  return def ? [def] : [];
                })();

        if (!cancelled) {
          setEnrollments(activeEnrollments);
          setCourses(visibleCourses);
          setSelectedCourseId((current) => {
            if (current && visibleCourses.some((c) => c.id === current)) return current;
            const defaultCourse =
              visibleCourses.find((c) => c.slug === 'snowflake') ?? visibleCourses[0];
            return defaultCourse?.id ?? '';
          });
        }
      } catch (err) {
        if (err instanceof CustomAuthError && err.status === 401) {
          if (!cancelled) onAuthExpired();
          return;
        }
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
  }, [catalogTick, onAuthExpired, user.id, user.role]);

  useEffect(() => {
    if (!selectedCourseId) return;
    let cancelled = false;

    const loadCourseContent = async () => {
      const contentCacheKey = `courseContent:${selectedCourseId}`;
      const cachedContent =
        reloadTick === 0
          ? getPortalCache<{
              modules: ModuleRow[];
              topicsByModule: Record<string, TopicRow[]>;
              completedIds: string[];
            }>(contentCacheKey)
          : null;

      if (cachedContent) {
        setModules(cachedContent.modules);
        setTopicsByModule(cachedContent.topicsByModule);
        setCompletedIds(new Set(cachedContent.completedIds));
        const nextModId = pendingModuleIdRef.current;
        pendingModuleIdRef.current = null;
        const nextTopicId = pendingTopicIdRef.current;
        pendingTopicIdRef.current = null;
        if (nextTopicId) {
          const matched =
            Object.values(cachedContent.topicsByModule)
              .flat()
              .find((t) => t.id === nextTopicId) ?? null;
          setSelectedTopic(matched);
        } else {
          setSelectedTopic(null);
          const fallbackModId =
            (nextModId && cachedContent.modules.some((m) => m.id === nextModId) ? nextModId : null) ??
            cachedContent.modules[0]?.id ??
            null;
          setOpenModuleIds(new Set(fallbackModId ? [fallbackModId] : []));
          setSidebarOpenModules(new Set(fallbackModId ? [fallbackModId] : []));
        }
        setLoadingContent(false);
        return;
      }

      setLoadingContent(true);
      setError('');
      setProgressMessage('');

      try {
        const enrollment = enrollments.find((e) => e.course_id === selectedCourseId);
        const token = getCustomToken();

        const progressPromise: Promise<Set<string>> =
          enrollment && token
            ? customAuth('student.listProgress', {
                token,
                enrollmentId: enrollment.id,
              })
                .then((res) => {
                  const done = new Set<string>();
                  if (Array.isArray(res.progress)) {
                    for (const row of res.progress) {
                      if (row.completed_at) done.add(row.topic_id);
                    }
                  }
                  return done;
                })
                .catch(() => new Set<string>())
            : Promise.resolve(new Set<string>());

        const [modRes, done] = await Promise.all([
          supabase
            .from('course_modules')
            .select('id,course_id,module_number,title,duration,description,project_headline')
            .eq('course_id', selectedCourseId)
            .order('module_number'),
          progressPromise,
        ]);

        if (modRes.error) throw modRes.error;
        const courseModules = (modRes.data ?? []) as ModuleRow[];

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

        setPortalCache(contentCacheKey, {
          modules: courseModules,
          topicsByModule: grouped,
          completedIds: [...done],
        });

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
              setOpenModuleIds((curr) => new Set([...curr, matched.module_id]));
              setSidebarOpenModules((curr) => new Set([...curr, matched.module_id]));
            }
          } else {
            setSelectedTopic(null);
            const fallbackModId =
              (nextModId && courseModules.some((m) => m.id === nextModId) ? nextModId : null) ??
              courseModules[0]?.id ??
              null;
            setOpenModuleIds(new Set(fallbackModId ? [fallbackModId] : []));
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

  const toggleModule = (moduleId: string) => {
    setOpenModuleIds((current) => {
      const next = new Set(current);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  const toggleSidebarModule = useCallback((moduleId: string) => {
    setSidebarOpenModules((current) => {
      const next = new Set(current);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  }, []);

  const allExpanded = modules.length > 0 && openModuleIds.size === modules.length;
  const toggleAllModules = () => {
    if (allExpanded) setOpenModuleIds(new Set());
    else setOpenModuleIds(new Set(modules.map((m) => m.id)));
  };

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
    if (!selectedTopic || !selectedCourseId) return;
    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    const nextCompleted = !completedIds.has(selectedTopic.id);
    setSavingProgress(true);
    setProgressMessage('');
    try {
      const res = await customAuth('student.updateProgress', {
        token,
        ...(activeEnrollment ? { enrollmentId: activeEnrollment.id } : { courseId: selectedCourseId }),
        topicId: selectedTopic.id,
        completed: nextCompleted,
      });
      if (res.enrollment && !activeEnrollment) {
        setEnrollments((prev) => [
          ...prev,
          {
            id: res.enrollment!.id,
            status: res.enrollment!.status as StudentEnrollment['status'],
            enrolled_at: res.enrollment!.enrolled_at,
            completed_at: null,
            course_id: res.enrollment!.course_id,
            courses: null,
          },
        ]);
      }
      setCompletedIds((current) => {
        const next = new Set(current);
        if (nextCompleted) next.add(selectedTopic.id);
        else next.delete(selectedTopic.id);
        return next;
      });
      setProgressMessage(nextCompleted ? 'Class marked complete!' : 'Class marked incomplete.');
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setProgressMessage(err instanceof Error ? err.message : 'Unable to save progress.');
    } finally {
      setSavingProgress(false);
    }
  }, [activeEnrollment, completedIds, onAuthExpired, selectedCourseId, selectedTopic]);

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return modules.map((mod) => ({ mod, topics: topicsByModule[mod.id] ?? [] }));

    return modules
      .map((mod) => {
        const modTopics = topicsByModule[mod.id] ?? [];
        const modMatches =
          mod.title.toLowerCase().includes(q) ||
          (mod.description ?? '').toLowerCase().includes(q);
        const matchingTopics = modTopics.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            (t.summary ?? '').toLowerCase().includes(q),
        );
        if (modMatches) return { mod, topics: modTopics };
        if (matchingTopics.length > 0) return { mod, topics: matchingTopics };
        return null;
      })
      .filter((entry): entry is { mod: ModuleRow; topics: TopicRow[] } => entry !== null);
  }, [modules, searchQuery, topicsByModule]);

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
          completedCount={flatTopics.filter((t) => completedIds.has(t.id)).length}
          totalTopics={flatTopics.length}
          saving={savingProgress}
          progressMessage={progressMessage}
          onSelectTopic={selectTopicById}
          onToggleComplete={() => void toggleTopicComplete()}
          focusMode={focusMode}
          onToggleFocusMode={onToggleFocusMode}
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
              invalidatePortalCache('courseContent:');
              invalidatePortalCache('overview:');
              setTopicModal(null);
              pendingTopicIdRef.current = savedId || selectedTopic.id;
              setProgressMessage('Topic saved successfully.');
              setReloadTick((t) => t + 1);
            }}
            onDeleted={() => {
              invalidatePortalCache('courseContent:');
              invalidatePortalCache('overview:');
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
            Select a learning path to explore its modules, lessons, videos, and hands-on lab guides.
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
        <PortalCourseSkeleton />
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
          {(isAdmin || courses.length > 1) && (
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
          )}

          {selectedCourse && (
            <section className="portal-selected-course">
              <div className="portal-selected-course-copy">
                <div className="portal-selected-title-row">
                  <h2>{selectedCourse.title}</h2>
                  {isAdmin && (
                    <button
                      type="button"
                      className="portal-dark-edit-btn"
                      onClick={() => setShowCourseModal(true)}
                    >
                      <IconEdit size={13} /> Edit course
                    </button>
                  )}
                </div>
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
                <h2>Curriculum</h2>
                <small>
                  {isAdmin
                    ? 'Edit modules, add lessons, attach video links, and manage class files.'
                    : 'Open any module to start a lesson, watch recordings, and access lab files.'}
                </small>
              </div>
              <div className="portal-curriculum-head-actions">
                <span className="portal-count-pill">
                  {loadingContent
                    ? 'Loading…'
                    : `${modules.length} module${modules.length === 1 ? '' : 's'} · ${totalTopics} topic${totalTopics === 1 ? '' : 's'}`}
                </span>
                {modules.length > 1 && (
                  <button
                    type="button"
                    className="portal-secondary portal-btn-sm"
                    onClick={toggleAllModules}
                  >
                    {allExpanded ? 'Collapse all' : 'Expand all'}
                  </button>
                )}
                {isAdmin && selectedCourse && (
                  <button
                    type="button"
                    className="portal-primary portal-btn-sm"
                    onClick={() => setModuleModal({ mode: 'create', module: null })}
                  >
                    <IconPlus size={13} /> Add module
                  </button>
                )}
              </div>
            </div>

            {modules.length > 0 && (
              <div className="portal-curriculum-search-bar">
                <IconSearch size={14} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search modules or topics…"
                />
              </div>
            )}

            {loadingContent ? (
              <PortalListSkeleton rows={4} label="Loading modules and topics…" />
            ) : modules.length === 0 ? (
              <div className="sub-empty">
                <span className="portal-resource-empty-icon">
                  <IconLayers size={16} />
                </span>
                <strong>No modules added yet</strong>
                <small>
                  {isAdmin
                    ? 'Click "Add module" above to start building this course curriculum.'
                    : 'Course modules will appear here once published by your instructor.'}
                </small>
                {isAdmin && selectedCourse && (
                  <button
                    type="button"
                    className="portal-primary portal-btn-sm"
                    onClick={() => setModuleModal({ mode: 'create', module: null })}
                    style={{ marginTop: 6 }}
                  >
                    <IconPlus size={13} /> Add first module
                  </button>
                )}
              </div>
            ) : filteredModules.length === 0 ? (
              <p className="portal-empty-note">No modules or topics match &ldquo;{searchQuery}&rdquo;.</p>
            ) : (
              <div className="portal-module-stack">
                {filteredModules.map(({ mod, topics: modTopics }) => {
                  const open = openModuleIds.has(mod.id) || Boolean(searchQuery.trim());
                  return (
                    <div className={`portal-module ${open ? 'open' : ''}`} key={mod.id}>
                      <div className="portal-module-header-row">
                        <button
                          type="button"
                          className="portal-module-trigger"
                          aria-expanded={open}
                          onClick={() => toggleModule(mod.id)}
                        >
                          <span className="portal-module-index">
                            {String(mod.module_number).padStart(2, '0')}
                          </span>
                          <span className="portal-module-copy">
                            <span className="portal-module-title-line">
                              <b>{mod.title}</b>
                              {mod.duration && (
                                <em className="portal-module-dur">{mod.duration}</em>
                              )}
                            </span>
                            <small>{mod.description || 'Module overview'}</small>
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

                        {isAdmin && (
                          <button
                            type="button"
                            className="portal-row-edit-btn"
                            title={`Edit Module ${String(mod.module_number).padStart(2, '0')}`}
                            aria-label={`Edit Module ${String(mod.module_number).padStart(2, '0')}`}
                            onClick={() => setModuleModal({ mode: 'edit', module: mod })}
                          >
                            <IconEdit size={14} />
                          </button>
                        )}
                      </div>

                      {open && (
                        <div className="portal-topic-list">
                          {mod.project_headline && (
                            <div className="portal-module-milestone">
                              <IconTerminal size={13} />
                              <span>
                                <b>Milestone:</b> {mod.project_headline}
                              </span>
                            </div>
                          )}

                          {modTopics.length === 0 ? (
                            <p className="portal-muted portal-topic-empty">
                              No topics added to this module yet.
                            </p>
                          ) : (
                            modTopics.map((topic, tIdx) => {
                              const done = completedIds.has(topic.id);
                              const hasVideo = Boolean(
                                topic.video_url && /^https?:\/\//i.test(topic.video_url),
                              );
                              const filesCount = countTopicResources(topic);

                              return (
                                <div
                                  className={`portal-topic-card ${done ? 'is-done' : ''}`}
                                  key={topic.id}
                                >
                                  <button
                                    type="button"
                                    className="portal-topic-card-main"
                                    onClick={() => openTopic(topic)}
                                  >
                                    <span className="portal-topic-num">
                                      {done ? (
                                        <IconCheck size={13} />
                                      ) : (
                                        `${mod.module_number}.${topic.topic_number || tIdx + 1}`
                                      )}
                                    </span>

                                    <span className="portal-topic-text">
                                      <b>{topic.title}</b>
                                      <span className="portal-topic-meta-line">
                                        {topic.duration && (
                                          <span className="portal-topic-pill">
                                            <IconClock size={11} />
                                            {topic.duration}
                                          </span>
                                        )}
                                        <span
                                          className={`portal-topic-pill ${
                                            hasVideo ? 'is-video-ready' : 'is-video-pending'
                                          }`}
                                        >
                                          <IconPlay size={10} />
                                          {hasVideo ? 'Video ready' : 'No video'}
                                        </span>
                                        {filesCount > 0 && (
                                          <span className="portal-topic-pill">
                                            <IconFileText size={11} />
                                            {filesCount} file{filesCount === 1 ? '' : 's'}
                                          </span>
                                        )}
                                        {topic.hands_on_lab && (
                                          <span className="portal-topic-pill">
                                            <IconTerminal size={11} />
                                            Lab
                                          </span>
                                        )}
                                      </span>
                                      {topic.summary && (
                                        <span className="portal-topic-summary">
                                          {topic.summary}
                                        </span>
                                      )}
                                    </span>

                                    <span className="portal-topic-cta">
                                      Open <IconChevronRight size={14} />
                                    </span>
                                  </button>

                                  {isAdmin && (
                                    <button
                                      type="button"
                                      className="portal-row-edit-btn"
                                      title={`Edit "${topic.title}"`}
                                      aria-label={`Edit "${topic.title}"`}
                                      onClick={() =>
                                        setTopicModal({
                                          mode: 'edit',
                                          moduleId: mod.id,
                                          topic,
                                        })
                                      }
                                    >
                                      <IconEdit size={14} />
                                    </button>
                                  )}
                                </div>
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
                invalidatePortalCache('courseContent:');
                invalidatePortalCache('overview:');
                setTopicModal(null);
                pendingTopicIdRef.current = savedId || null;
                setReloadTick((t) => t + 1);
              }}
              onDeleted={() => {
                invalidatePortalCache('courseContent:');
                invalidatePortalCache('overview:');
                setTopicModal(null);
                setSelectedTopic(null);
                setReloadTick((t) => t + 1);
              }}
            />
          )}

          {moduleModal && selectedCourse && (
            <ModuleEditorModal
              mode={moduleModal.mode}
              courseId={selectedCourse.id}
              courseTitle={selectedCourse.title}
              initialModule={moduleModal.module}
              onClose={() => setModuleModal(null)}
              onAuthExpired={onAuthExpired}
              onSaved={(savedModId) => {
                invalidatePortalCache('courseContent:');
                invalidatePortalCache('overview:');
                setModuleModal(null);
                pendingModuleIdRef.current = savedModId || null;
                setReloadTick((t) => t + 1);
              }}
              onDeleted={() => {
                invalidatePortalCache('courseContent:');
                invalidatePortalCache('overview:');
                setModuleModal(null);
                setReloadTick((t) => t + 1);
              }}
            />
          )}

          {showCourseModal && selectedCourse && (
            <CourseEditorModal
              course={selectedCourse}
              onClose={() => setShowCourseModal(false)}
              onAuthExpired={onAuthExpired}
              onSaved={() => {
                invalidatePortalCache('courses');
                invalidatePortalCache('overview:');
                setShowCourseModal(false);
                setCatalogTick((t) => t + 1);
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
