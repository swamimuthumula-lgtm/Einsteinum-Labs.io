import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { COURSES_DATA } from './data/coursesData';
import type { Course } from './types';
import { LeadCaptureForm } from './components/LeadCaptureForm';
import { PortalPreview } from './PortalPreview';
import type { PortalView } from './components/PortalShell';
import { AuthPanel } from './components/AuthPanel';
import { ApprovalPending } from './components/ApprovalPending';
import { AccessPending } from './components/AccessPending';
import {
  clearCustomSession,
  customAuth,
  getCustomToken,
  type CustomUser,
} from './lib/customAuth';
import { getCachedUser, setCachedUser } from './lib/portalCache';
import TiltStackScroll, { type TiltStackCard } from '@/components/ui/tilt-stack-scroll';

const PART_ACCENTS = ['#0f9f9a', '#087f88', '#14b8a6', '#0d9488'];

const phaseNames = ['Foundations', 'Core engineering', 'Applied systems', 'Production ready'];

const SORTED_COURSES = [...COURSES_DATA].sort((a, b) =>
  a.slug === 'snowflake' ? -1 : b.slug === 'snowflake' ? 1 : 0,
);
const TOTAL_MODULES = COURSES_DATA.reduce((total, item) => total + item.modules.length, 0);
const TOTAL_TOPICS = COURSES_DATA.reduce(
  (total, item) => total + item.modules.reduce((sum, mod) => sum + mod.topics.length, 0),
  0,
);
const DEFAULT_COURSE = SORTED_COURSES[0] ?? COURSES_DATA[0];

const PORTAL_HASH_TO_VIEW: Record<string, PortalView> = {
  '#portal': 'dashboard',
  '#portal-course': 'course',
  '#portal-sql-practice': 'sql-practice',
  '#portal-python-practice': 'python-practice',
  '#portal-submissions': 'submissions',
  '#portal-admin': 'admin',
};

const PORTAL_VIEW_TO_HASH: Record<PortalView, string> = {
  dashboard: '#portal',
  course: '#portal-course',
  'sql-practice': '#portal-sql-practice',
  'python-practice': '#portal-python-practice',
  submissions: '#portal-submissions',
  admin: '#portal-admin',
};

function phases(course: Course) {
  const size = Math.max(1, Math.ceil(course.modules.length / 4));
  return Array.from({ length: Math.ceil(course.modules.length / size) }, (_, index) =>
    course.modules.slice(index * size, (index + 1) * size),
  );
}

type ModuleGroup = {
  key: string;
  partLabel?: string;
  sectionGroup?: string;
  modules: Course['modules'];
};

function groupModules(modules: Course['modules']): ModuleGroup[] {
  const groups: ModuleGroup[] = [];
  for (const mod of modules) {
    const partLabel = mod.partLabel;
    const sectionGroup = mod.sectionGroup;
    const last = groups[groups.length - 1];
    if (last && last.partLabel === partLabel && last.sectionGroup === sectionGroup) {
      last.modules.push(mod);
    } else {
      groups.push({
        key: `${partLabel ?? 'all'}-${sectionGroup ?? 'default'}-${groups.length}`,
        partLabel,
        sectionGroup,
        modules: [mod],
      });
    }
  }
  return groups;
}

export default function App() {
  const [user, setUser] = useState<CustomUser | null>(() =>
    getCustomToken() ? getCachedUser() : null,
  );
  const [hash, setHash] = useState(window.location.hash);
  const [authLoading, setAuthLoading] = useState(() =>
    Boolean(getCustomToken()) && !getCachedUser(),
  );
  const [selectedSlug, setSelectedSlug] = useState<Course['slug']>(DEFAULT_COURSE.slug);
  const [activePhase, setActivePhase] = useState<number | null>(0);
  const [showCourseDetails, setShowCourseDetails] = useState(true);
  const heroRef = useRef<HTMLElement>(null);
  const pillSlotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const bubbleRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const course = COURSES_DATA.find((item) => item.slug === selectedSlug) ?? DEFAULT_COURSE;
  const roadmap = useMemo(() => phases(course), [course]);
  const moduleGroups = useMemo(() => groupModules(course.modules), [course]);

  const tiltPartCards = useMemo<TiltStackCard[]>(() => {
    const groups =
      moduleGroups.length > 1
        ? moduleGroups.map((g, idx) => ({
            key: g.key,
            kicker: g.partLabel ?? `Part ${idx + 1}`,
            title: g.sectionGroup ?? g.partLabel ?? course.title,
            modules: g.modules,
          }))
        : roadmap.map((stage, idx) => ({
            key: `phase-${idx}`,
            kicker: `Phase ${String(idx + 1).padStart(2, '0')}`,
            title: phaseNames[idx] ?? `Phase ${idx + 1}`,
            modules: stage,
          }));

    return groups.map((group, idx) => {
      const firstMod = group.modules[0]?.moduleNumber ?? 1;
      const lastMod = group.modules[group.modules.length - 1]?.moduleNumber ?? firstMod;
      const totalTopics = group.modules.reduce((sum, m) => sum + m.topics.length, 0);
      const milestones = group.modules
        .map((m) => m.projectHeadline)
        .filter((p): p is string => Boolean(p))
        .slice(0, 3);

      return {
        title: group.title,
        kicker: `${group.kicker} · Modules ${String(firstMod).padStart(2, '0')}–${String(lastMod).padStart(2, '0')}`,
        description:
          group.modules[0]?.description ??
          `Master ${group.modules.length} core modules in ${course.title}.`,
        tags: milestones.length > 0 ? milestones : group.modules.map((m) => m.duration).slice(0, 3),
        modules: group.modules.map((m) => ({
          number: `M${String(m.moduleNumber).padStart(2, '0')}`,
          title: m.title,
          duration: m.duration,
          description: m.description,
          topics: m.topics.map((t) => ({
            id: t.id,
            title: t.title,
            duration: t.duration,
            summary: t.summary,
            keyTakeaways: t.keyTakeaways,
            handsOnLab: t.handsOnLab,
          })),
          project: m.projectHeadline,
        })),
        price: `${totalTopics} Topics`,
        priceNote: `${group.modules.length} module${group.modules.length === 1 ? '' : 's'}`,
        cta: 'Ask about this part',
        href: '#apply',
        onCtaClick: () =>
          document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' }),
        accent: PART_ACCENTS[idx % PART_ACCENTS.length],
      };
    });
  }, [course.title, moduleGroups, roadmap]);
  const portalView = PORTAL_HASH_TO_VIEW[hash] ?? null;
  const isAuthRoute = hash === '#login' || hash === '#signup';
  const isPendingRoute = hash === '#pending';
  const isLanding = portalView === null && !isAuthRoute && !isPendingRoute;

  useEffect(() => {
    const onHashChange = () => {
      setHash(window.location.hash);
      if (!window.location.hash || window.location.hash === '#top') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Restore session once on mount so anchor navigation does not refetch /me.
  useEffect(() => {
    const token = getCustomToken();
    if (!token) return;

    let cancelled = false;
    const restoreSession = async () => {
      try {
        const { user: currentUser } = await customAuth('me', { token });
        if (cancelled) return;
        setCachedUser(currentUser ?? null);
        setUser(currentUser ?? null);
      } catch {
        clearCustomSession();
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    };

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isLanding) return;
    const node = document.getElementById('programs');
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => node.classList.toggle('is-visible', entry.isIntersecting),
      { threshold: 0.18 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isLanding]);

  useEffect(() => {
    if (!isLanding) return;
    let rafId = 0;

    const updatePills = () => {
      rafId = 0;
      const hero = heroRef.current;
      const programsEl = document.getElementById('programs');
      const trackGrid = programsEl?.querySelector<HTMLElement>('.v2-track-grid') ?? null;
      const cards = Array.from(document.querySelectorAll<HTMLElement>('.v2-track'));
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const enableScrollFlight = !reducedMotion && window.innerWidth > 900;

      if (!hero || !programsEl || !trackGrid || cards.length < 3 || !enableScrollFlight) {
        bubbleRefs.current.forEach((pill) => {
          if (!pill) return;
          pill.style.transform = '';
          pill.style.opacity = '';
          pill.style.pointerEvents = '';
        });
        cards.forEach((card) => card.classList.add('is-revealed'));
        return;
      }

      const gridTopAtRest =
        trackGrid.getBoundingClientRect().top + window.scrollY;
      const targetGridViewportTop = Math.max(220, window.innerHeight * 0.48);
      const scrollSpan = Math.max(280, gridTopAtRest - targetGridViewportTop);
      const progress = Math.min(1, Math.max(0, window.scrollY / scrollSpan));
      const ease =
        progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      if (progress > 0.25) {
        programsEl.classList.add('is-visible');
      }

      bubbleRefs.current.forEach((pill, index) => {
        const slot = pillSlotRefs.current[index];
        const card = cards[index];
        if (!pill || !slot || !card) return;

        card.classList.toggle('is-revealed', progress > 0.42);

        if (progress <= 0.002) {
          pill.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
          pill.style.opacity = '1';
          pill.style.pointerEvents = 'auto';
          return;
        }

        const slotRect = slot.getBoundingClientRect();
        const targetRect = card.getBoundingClientRect();
        const dx = (targetRect.left + 22 - slotRect.left) * ease;
        const dy =
          (targetRect.top + 22 - slotRect.top) * ease - Math.sin(ease * Math.PI) * 14;
        const scale = 1 - ease * 0.08;
        const fade = progress <= 0.78 ? 1 : Math.max(0, 1 - (progress - 0.78) / 0.22);

        pill.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        pill.style.opacity = fade.toFixed(3);
        pill.style.pointerEvents = progress > 0.12 ? 'none' : 'auto';
      });
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updatePills);
    };

    updatePills();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [isLanding]);

  const handleSignOut = useCallback(() => {
    const token = getCustomToken();
    if (token) {
      void customAuth('logout', { token }).catch(() => { });
    }
    clearCustomSession();
    setUser(null);
    window.location.hash = '#login';
  }, []);

  const handleAuthenticated = useCallback((nextUser: CustomUser) => {
    setCachedUser(nextUser);
    setUser(nextUser);
    setAuthLoading(false);
  }, []);

  const handlePortalNavigate = useCallback((nextView: PortalView) => {
    window.location.hash = PORTAL_VIEW_TO_HASH[nextView];
  }, []);

  const jumpToSyllabus = () =>
    document.getElementById('syllabus')?.scrollIntoView({ behavior: 'smooth' });
  const jumpToDetails = () => {
    setShowCourseDetails(true);
    window.setTimeout(
      () => document.getElementById('course-details')?.scrollIntoView({ behavior: 'smooth' }),
      40,
    );
  };

  if (portalView !== null) {
    if (authLoading) {
      return <div className="v2-auth-loading">Loading your workspace…</div>;
    }
    if (!user) {
      return <AuthPanel initialMode="signin" onAuthenticated={handleAuthenticated} />;
    }
    if (user.approval_status !== 'approved') {
      return (
        <ApprovalPending
          status={user.approval_status === 'rejected' ? 'rejected' : 'pending'}
          onSignOut={handleSignOut}
        />
      );
    }
    if (portalView === 'admin' && user.role !== 'admin') {
      return <ApprovalPending status="rejected" onSignOut={handleSignOut} />;
    }
    return (
      <PortalPreview
        user={user}
        activeView={portalView}
        onNavigate={handlePortalNavigate}
        onSignOut={handleSignOut}
        onAuthExpired={handleSignOut}
      />
    );
  }

  if (isAuthRoute) {
    const authMode = hash === '#signup' ? 'signup' : 'signin';
    return (
      <AuthPanel
        key={authMode}
        initialMode={authMode}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (isPendingRoute) {
    return <AccessPending onSignOut={() => setUser(null)} />;
  }

  const hasProjects = Boolean(course.projects && course.projects.length > 0);
  const applySectionNumber = hasProjects ? '05' : '04';

  return (
    <div className="v2-app">
      <header className="v2-nav">
        <a className="v2-brand" href="#top">
          <span className="v2-brand-mark">E</span> EinsteiniumLabs.io
        </a>
        <nav>
          <a href="#programs">Programs</a>
          <a href="#syllabus">Syllabus</a>
          <a href={hasProjects ? '#projects' : '#course-details'}>
            {hasProjects ? 'Projects' : 'Curriculum'}
          </a>
          <a href="#apply">Talk to an advisor</a>
        </nav>
        <div className="v2-nav-auth">
          <a href={user ? '#portal' : '#login'}>{user ? 'Portal' : 'Sign in'}</a>
          <a className="v2-nav-signup" href={user ? '#portal' : '#signup'}>
            {user ? 'Open workspace ↗' : 'Create account ↗'}
          </a>
        </div>
      </header>

      <main id="top">
        <section ref={heroRef} className="v2-hero">
          <div className="v2-hero-glow" aria-hidden="true" />
          <div className="v2-eyebrow">
            <i /> Career-ready data &amp; AI programs
          </div>
          <h1>
            Learn data.
            <br />
            <em>Build what’s next.</em>
          </h1>
          <p className="v2-hero-copy">
            Career-ready learning paths for people who want to build real data and AI systems—not
            just complete lessons.
          </p>
          <div className="v2-actions">
            <button type="button" className="v2-primary" onClick={jumpToSyllabus}>
              Explore the syllabus <span>↗</span>
            </button>
            <button
              type="button"
              className="v2-secondary"
              onClick={() =>
                document.getElementById('programs')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              Choose a track
            </button>
          </div>
          <div className="v2-stats">
            <span>
              <strong>{COURSES_DATA.length}</strong> tracks
            </span>
            <span>
              <strong>{TOTAL_MODULES}+</strong> modules
            </span>
            <span>
              <strong>{TOTAL_TOPICS}+</strong> hands-on topics
            </span>
          </div>
          <div className="v2-hero-pills" aria-label="Available learning tracks">
            {SORTED_COURSES.map((item, index) => (
              <div
                key={item.slug}
                ref={(node) => {
                  pillSlotRefs.current[index] = node;
                }}
                className="v2-hero-pill-slot"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <button
                  type="button"
                  ref={(node) => {
                    bubbleRefs.current[index] = node;
                  }}
                  className={`v2-hero-pill ${item.slug === selectedSlug ? 'is-selected' : ''}`}
                  onClick={() => {
                    setSelectedSlug(item.slug);
                    setActivePhase(0);
                    window.setTimeout(
                      () =>
                        document
                          .getElementById('programs')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
                      60,
                    );
                  }}
                >
                  <span className="v2-hero-pill-num">0{index + 1}</span>
                  <span className="v2-hero-pill-copy">
                    <strong>{item.title}</strong>
                    <small>{item.duration}</small>
                  </span>
                  <span className="v2-hero-pill-arrow" aria-hidden="true">
                    ↗
                  </span>
                </button>
              </div>
            ))}
          </div>
          <div className="v2-hero-connector" aria-hidden="true">
            <span className="v2-hero-connector-line" />
          </div>
        </section>

        <section id="programs" className="v2-section v2-programs">
          <div className="v2-section-kicker">01 / Choose your direction</div>
          <div className="v2-section-heading">
            <h2>
              One platform.
              <br />
              Three ways forward.
            </h2>
            <p>
              Start with the role you want next. Each program is structured around the tools,
              decisions, and projects that shape the work.
            </p>
          </div>
          <div className="v2-track-grid">
            {SORTED_COURSES.map((item, index) => (
              <button
                type="button"
                key={item.slug}
                className={`v2-track ${item.slug === selectedSlug ? 'is-selected' : ''}`}
                onClick={() => {
                  setSelectedSlug(item.slug);
                  setActivePhase(0);
                  window.setTimeout(
                    () =>
                      document
                        .getElementById('syllabus')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
                    120,
                  );
                }}
              >
                <span className="v2-track-number">0{index + 1}</span>
                <strong>{item.title}</strong>
                <span>
                  {item.duration} · {item.level}
                </span>
                <b>Open path ↗</b>
              </button>
            ))}
          </div>
          <div className="v2-hero-connector" aria-hidden="true">
            <span className="v2-hero-connector-line" />
          </div>
        </section>

        <section id="syllabus" className="v2-section v2-roadmap">
          <div className="v2-section-kicker">02 / The learning path</div>
          <div className="v2-section-heading">
            <h2>
              {course.title}
              <br />
              <em>unfolds in phases.</em>
            </h2>
            <p>
              Follow the path from foundations to production. Select a phase to inspect its modules
              and outcomes.
            </p>
          </div>
          <div className="v2-roadmap-card">
            <div className="v2-roadmap-top">
              <span>Selected track</span>
              <strong>
                {course.modules.length} modules · {course.duration}
              </strong>
            </div>
            <div className="v2-roadmap-layout">
              <div className="v2-phase-list">
                {roadmap.map((stage, index) => (
                  <button
                    type="button"
                    key={stage[0].id}
                    className={`v2-phase ${index === activePhase ? 'is-active' : ''}`}
                    onClick={() => {
                      setActivePhase(index === activePhase ? null : index);
                      setShowCourseDetails(true);
                    }}
                    aria-expanded={index === activePhase}
                  >
                    <span className="v2-phase-node">0{index + 1}</span>
                    <span className="v2-phase-copy">
                      <small>
                        Module {stage[0].moduleNumber}–{stage[stage.length - 1].moduleNumber}
                      </small>
                      <strong>{phaseNames[index] ?? `Phase ${index + 1}`}</strong>
                      <span>
                        {stage[0].title}
                        {stage.length > 1 ? ` + ${stage.length - 1} more` : ''}
                      </span>
                      <b>
                        {stage.reduce((sum, item) => sum + item.topics.length, 0)} topics
                      </b>
                    </span>
                    <i>{index === activePhase ? '−' : '+'}</i>
                  </button>
                ))}
              </div>
              <div className={`v2-phase-detail ${activePhase === null ? 'is-collapsed' : ''}`}>
                {activePhase !== null && roadmap[activePhase] ? (
                  <>
                    <span>Current phase · {String(activePhase + 1).padStart(2, '0')}</span>
                    <h3>{phaseNames[activePhase] ?? 'Learning phase'}</h3>
                    <p>{roadmap[activePhase][0].description}</p>
                    <div className="v2-detail-meta">
                      <span>
                        {roadmap[activePhase].reduce((sum, item) => sum + item.topics.length, 0)}{' '}
                        topics
                      </span>
                      <span>{roadmap[activePhase].map((item) => item.title).join(' · ')}</span>
                    </div>
                    <button type="button" onClick={jumpToDetails}>
                      View module breakdown ↓
                    </button>
                  </>
                ) : (
                  <span>Select a phase to see its explanation.</span>
                )}
              </div>
            </div>
          </div>
          <div className="v2-hero-connector" aria-hidden="true">
            <span className="v2-hero-connector-line" />
          </div>
        </section>

        {showCourseDetails && (
          <TiltStackScroll
            key={course.slug}
            id="course-details"
            eyebrow="03 / Course details"
            heading={`${course.title} — parts & topics`}
            cards={tiltPartCards}
            height="100svh"
            snap={false}
            nextSectionId={hasProjects ? 'projects' : 'outcomes'}
            nextSectionLabel={hasProjects ? '04 / Build the work' : 'Next section'}
          />
        )}

        {course.projects && course.projects.length > 0 && (
          <section id="projects" className="v2-section v2-projects">
            <div className="v2-projects-intro">
              <div>
                <div className="v2-section-kicker">04 / Build the work</div>
                <h2>
                  From learning path
                  <br />
                  <em>to shipped system.</em>
                </h2>
              </div>
              <p>
                {course.projects.length} end-to-end capstone
                {course.projects.length === 1 ? '' : 's'} turn the curriculum into evidence of what
                you can build—from governed data foundations to production AI agents.
              </p>
            </div>
            <div className="v2-project-grid">
              {course.projects.map((project) => (
                <article className="v2-project-card" key={project.id}>
                  <div className="v2-project-card-top">
                    <span>{project.number}</span>
                    <i>↗</i>
                  </div>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <div className="v2-project-stack">
                    <small>Technology stack</small>
                    <div>
                      {project.techStack.map((tool) => (
                        <b key={tool}>{tool}</b>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <LeadCaptureForm selectedSlug={selectedSlug} sectionNumber={applySectionNumber} />
      </main>

      <footer className="v2-footer">
        <div className="v2-footer-main">
          <div>
            <a className="v2-footer-brand" href="#top">
              <span className="v2-brand-mark">E</span> EinsteiniumLabs.io
            </a>
            <p>Career-ready learning paths for people building what’s next in data and AI.</p>
          </div>
          <div className="v2-footer-links">
            <div>
              <small>Explore</small>
              <a href="#programs">Programs</a>
              <a href="#syllabus">Syllabus</a>
              <a href={hasProjects ? '#projects' : '#course-details'}>
                {hasProjects ? 'Projects' : 'Modules'}
              </a>
            </div>
            <div>
              <small>Start here</small>
              <a href="#apply">Talk to an advisor</a>
              <a href="#portal">Member portal</a>
            </div>
          </div>
        </div>
        <div className="v2-footer-bottom">
          <span>© 2026 EinsteiniumLabs.io</span>
          <span>Built for curious, serious builders.</span>
        </div>
      </footer>
    </div>
  );
}
