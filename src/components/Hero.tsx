import { useState, useRef, useEffect } from 'react';
import { COURSES_DATA } from '../data/coursesData';
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DatabaseIcon,
  BrainIcon,
  CloudIcon,
  TerminalIcon,
} from './Icons';

interface Props {
  activeCourseSlug: string;
  onSelectCourse: (courseSlug: string) => void;
  onExploreCourses: (courseSlug?: string) => void;
  onApplyNow: () => void;
}

const SHORT_NAMES: Record<string, string> = {
  'data-analyst': 'Data Analyst',
  'data-scientist': 'Data Scientist',
  snowflake: 'Snowflake AI',
};

const COMPACT_NAMES: Record<string, string> = {
  'data-analyst': 'Analyst',
  'data-scientist': 'Scientist',
  snowflake: 'Snowflake',
};

export const Hero = ({
  activeCourseSlug,
  onSelectCourse,
  onExploreCourses,
  onApplyNow,
}: Props) => {
  const [moduleIndexes, setModuleIndexes] = useState<Record<string, number>>({});
  const moduleStripRef = useRef<HTMLDivElement>(null);

  const totalModules = COURSES_DATA.reduce((sum, c) => sum + c.modules.length, 0);
  const totalTopics = COURSES_DATA.reduce(
    (sum, c) => sum + c.modules.reduce((mSum, m) => mSum + m.topics.length, 0),
    0
  );

  const activeCourse =
    COURSES_DATA.find((c) => c.slug === activeCourseSlug) || COURSES_DATA[0];
  const selectedIdx = Math.min(
    moduleIndexes[activeCourse.slug] ?? 0,
    activeCourse.modules.length - 1
  );
  const activeModule = activeCourse.modules[selectedIdx];
  const previewTopics = activeModule.topics.slice(0, 3);
  const previewLabTopic =
    activeModule.topics.find((t) => Boolean(t.handsOnLab)) ?? activeModule.topics[0];
  const courseTopicCount = activeCourse.modules.reduce(
    (sum, m) => sum + m.topics.length,
    0
  );

  const setActiveModuleIndex = (nextIdx: number) => {
    const bounded = Math.max(0, Math.min(nextIdx, activeCourse.modules.length - 1));
    setModuleIndexes((prev) => ({ ...prev, [activeCourse.slug]: bounded }));
  };

  useEffect(() => {
    const strip = moduleStripRef.current;
    if (!strip) return;
    const activeBtn = strip.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (activeBtn && strip.scrollWidth > strip.clientWidth) {
      activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [selectedIdx, activeCourse.slug]);

  const renderTrackIcon = (slug: string) => {
    switch (slug) {
      case 'data-analyst':
        return <DatabaseIcon size={16} aria-hidden="true" />;
      case 'data-scientist':
        return <BrainIcon size={16} aria-hidden="true" />;
      case 'snowflake':
        return <CloudIcon size={16} aria-hidden="true" />;
      default:
        return <DatabaseIcon size={16} aria-hidden="true" />;
    }
  };

  return (
    <section className="hero-section">
      <div className="section-container hero-container">
        <div className="hero-copy">
          <h1 className="hero-headline">
            Read the full engineering syllabus before you enroll
          </h1>

          <p className="hero-subtext">
            Three career tracks—{totalModules} structured modules and {totalTopics} inspectable topics with hands-on labs—open for review on this page.
          </p>

          <div className="hero-actions-group">
            <button
              type="button"
              className="btn-hero-primary"
              onClick={() => onExploreCourses(activeCourse.slug)}
            >
              <span>Inspect {SHORT_NAMES[activeCourse.slug]} syllabus</span>
              <ArrowRightIcon size={16} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="btn-hero-secondary"
              onClick={onApplyNow}
            >
              <span>Request batch schedule</span>
            </button>
          </div>

          <dl className="hero-facts-strip">
            <div className="hero-fact-cell">
              <dt>Curriculum scope</dt>
              <dd>{COURSES_DATA.length} tracks &middot; {totalModules} modules &middot; {totalTopics} topics</dd>
            </div>
            <div className="hero-fact-cell">
              <dt>Delivery formats</dt>
              <dd>Weekend cohorts, weekday fast-track, or 1:1 mentored</dd>
            </div>
          </dl>
        </div>

        <div className="hero-blueprint" aria-label="Interactive syllabus blueprint">
          <div className="blueprint-track-bar" role="tablist" aria-label="Preview track curriculum">
            {COURSES_DATA.map((course) => {
              const isSelected = course.slug === activeCourse.slug;
              return (
                <button
                  key={course.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`blueprint-track-btn ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => onSelectCourse(course.slug)}
                >
                  {renderTrackIcon(course.slug)}
                  <span className="track-label-desktop">{SHORT_NAMES[course.slug]}</span>
                  <span className="track-label-mobile">{COMPACT_NAMES[course.slug]}</span>
                </button>
              );
            })}
          </div>

          <div className="blueprint-map-wrap">
            <div className="blueprint-map-meta">
              <div className="blueprint-course-summary">
                <span className="blueprint-course-name">{activeCourse.title}</span>
                <span className="blueprint-course-count">
                  {activeCourse.modules.length} modules &middot; {courseTopicCount} topics
                </span>
              </div>

              <div className="blueprint-stepper" aria-label="Step through modules">
                <button
                  type="button"
                  className="blueprint-step-btn"
                  onClick={() => setActiveModuleIndex(selectedIdx - 1)}
                  disabled={selectedIdx === 0}
                  aria-label="Previous module"
                >
                  <ChevronLeftIcon size={16} aria-hidden="true" />
                </button>
                <span className="blueprint-step-readout">
                  {String(selectedIdx + 1).padStart(2, '0')}/{String(activeCourse.modules.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  className="blueprint-step-btn"
                  onClick={() => setActiveModuleIndex(selectedIdx + 1)}
                  disabled={selectedIdx === activeCourse.modules.length - 1}
                  aria-label="Next module"
                >
                  <ChevronRightIcon size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              ref={moduleStripRef}
              className="blueprint-module-strip"
              role="group"
              aria-label={`Select module in ${activeCourse.title} to preview`}
            >
              {activeCourse.modules.map((mod, idx) => {
                const isModActive = idx === selectedIdx;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    aria-pressed={isModActive}
                    title={`Module ${mod.moduleNumber}: ${mod.title}`}
                    className={`blueprint-mod-seg ${isModActive ? 'is-active' : ''}`}
                    style={{ flexGrow: mod.topics.length }}
                    onClick={() => setActiveModuleIndex(idx)}
                  >
                    <span className="blueprint-seg-code">
                      {String(mod.moduleNumber).padStart(2, '0')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="blueprint-specimen-body">
            <div className="specimen-module-row">
              <span className="specimen-mod-num">
                M{String(activeModule.moduleNumber).padStart(2, '0')}
              </span>
              <div className="specimen-mod-info">
                <div className="specimen-mod-name">{activeModule.title}</div>
                <div className="specimen-mod-sub">
                  {activeModule.duration} &middot; {activeModule.topics.length} topics
                </div>
              </div>
            </div>

            <ol className="specimen-topics">
              {previewTopics.map((topic, idx) => (
                <li key={topic.id} className="specimen-topic-item">
                  <span className="specimen-topic-code">
                    {String(activeModule.moduleNumber).padStart(2, '0')}.{idx + 1}
                  </span>
                  <span className="specimen-topic-title">{topic.title}</span>
                  <span className="specimen-topic-dur">{topic.duration}</span>
                </li>
              ))}
            </ol>

            {activeModule.topics.length > 3 && (
              <div className="specimen-more-note">
                +{activeModule.topics.length - 3} more topics in Module {String(activeModule.moduleNumber).padStart(2, '0')}
              </div>
            )}

            {previewLabTopic?.handsOnLab && (
              <div className="specimen-lab">
                <div className="specimen-lab-head">
                  <TerminalIcon size={14} aria-hidden="true" />
                  <span>Hands-on lab deliverable</span>
                </div>
                <p className="specimen-lab-copy">{previewLabTopic.handsOnLab}</p>
              </div>
            )}
          </div>

          <div className="specimen-footer">
            <span className="specimen-tools">
              {activeCourse.tools.slice(0, 4).join(' · ')}
            </span>
            <button
              type="button"
              className="specimen-jump-btn"
              onClick={() => onExploreCourses(activeCourse.slug)}
            >
              <span>Open full syllabus</span>
              <ArrowRightIcon size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
