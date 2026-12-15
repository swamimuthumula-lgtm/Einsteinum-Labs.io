import { useState, useRef } from 'react';
import { COURSES_DATA } from '../data/coursesData';
import { CourseCurriculumAccordion } from './CourseCurriculumAccordion';
import {
  DatabaseIcon,
  BrainIcon,
  CloudIcon,
  ClockIcon,
  ArrowRightIcon,
  CheckIcon,
  BookOpenIcon,
  BriefcaseIcon,
  CheckCircleIcon,
} from './Icons';

interface Props {
  onSelectCourseForApplication: (courseSlug: string) => void;
  selectedCourseSlug?: string;
  onActiveCourseChange?: (courseSlug: string) => void;
}

export const CoursesSection = ({
  onSelectCourseForApplication,
  selectedCourseSlug,
  onActiveCourseChange,
}: Props) => {
  const [localSlug, setLocalSlug] = useState<string>('data-analyst');
  const activeCourseSlug = selectedCourseSlug ?? localSlug;
  const spotlightRef = useRef<HTMLDivElement>(null);

  const handleSelectCourseCard = (slug: string) => {
    setLocalSlug(slug);
    onActiveCourseChange?.(slug);
    if (window.innerWidth <= 1024 && spotlightRef.current) {
      spotlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeCourse = COURSES_DATA.find((c) => c.slug === activeCourseSlug) || COURSES_DATA[0];

  const getCourseIcon = (slug: string) => {
    switch (slug) {
      case 'data-analyst':
        return <DatabaseIcon size={20} aria-hidden="true" />;
      case 'data-scientist':
        return <BrainIcon size={20} aria-hidden="true" />;
      case 'snowflake':
        return <CloudIcon size={20} aria-hidden="true" />;
      default:
        return <DatabaseIcon size={20} aria-hidden="true" />;
    }
  };

  return (
    <section id="courses-section" className="courses-section">
      <div className="section-container">
        <div className="section-header">
          <span className="section-kicker">Programs</span>
          <h2 className="section-title">Choose a specialization to inspect</h2>
          <p className="section-subtitle">
            Each program opens below with its complete tech stack, job outcomes, and expandable module-by-module topics.
          </p>
        </div>

        <div className="course-tabs-grid" role="group" aria-label="Select a course">
          {COURSES_DATA.map((course) => {
            const isActive = course.slug === activeCourseSlug;
            const totalTopics = course.modules.reduce((acc, m) => acc + m.topics.length, 0);

            return (
              <button
                key={course.id}
                type="button"
                className={`course-card-tab ${isActive ? 'is-active-tab' : ''}`}
                onClick={() => handleSelectCourseCard(course.slug)}
                aria-pressed={isActive}
                style={{
                  borderColor: isActive ? course.colorScheme.primary : undefined,
                  borderTopWidth: isActive ? '3px' : undefined,
                  boxShadow: isActive ? `0 0 0 1px ${course.colorScheme.primary}, 0 10px 25px -8px rgba(15, 23, 42, 0.12)` : undefined,
                }}
              >
                <span className="tab-top-row">
                  <span
                    className="tab-icon-box"
                    style={{
                      backgroundColor: course.colorScheme.chipBg,
                      color: course.colorScheme.chipText,
                    }}
                  >
                    {getCourseIcon(course.slug)}
                  </span>
                  <span
                    className="tab-badge-pill"
                    style={{
                      backgroundColor: course.colorScheme.chipBg,
                      color: course.colorScheme.chipText,
                    }}
                  >
                    {course.badge}
                  </span>
                </span>

                <span className="tab-course-title">{course.title}</span>
                <span className="tab-course-tagline">{course.tagline}</span>

                <span className="tab-stats-strip">
                  <span className="tab-stat-item">
                    <BookOpenIcon size={14} aria-hidden="true" />
                    <span>{course.modules.length} Modules &bull; {totalTopics} Topics</span>
                  </span>
                  <span className="tab-stat-item">
                    <ClockIcon size={14} aria-hidden="true" />
                    <span>{course.duration}</span>
                  </span>
                </span>

                <span className="tab-selection-indicator">
                  {isActive ? (
                    <span className="indicator-active" style={{ color: course.colorScheme.chipText }}>
                      <CheckIcon size={15} aria-hidden="true" /> Viewing syllabus below
                    </span>
                  ) : (
                    <span className="indicator-inactive">
                      View syllabus &rarr;
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div ref={spotlightRef} className="active-course-spotlight">
          <div className="spotlight-header">
            <div className="spotlight-left">
              <div className="spotlight-badge-row">
                <span
                  className="spotlight-pill"
                  style={{
                    backgroundColor: activeCourse.colorScheme.chipBg,
                    color: activeCourse.colorScheme.chipText,
                  }}
                >
                  {activeCourse.badge}
                </span>
                <span className="spotlight-level-pill">
                  {activeCourse.level}
                </span>
              </div>
              <h3 className="spotlight-title">{activeCourse.title}</h3>
              {activeCourse.subtitle && (
                <p className="spotlight-subtitle-text">{activeCourse.subtitle}</p>
              )}
              <p className="spotlight-overview">{activeCourse.overview}</p>

              {activeCourse.compositionSplit && activeCourse.compositionSplit.length > 0 && (
                <div className="composition-split-wrap" aria-label="Course Focus Split">
                  <div className="composition-bar">
                    {activeCourse.compositionSplit.map((part, idx) => (
                      <div
                        key={idx}
                        className={`composition-fill fill-${part.accent || 'primary'}`}
                        style={{ width: `${part.percentage}%` }}
                      />
                    ))}
                  </div>
                  <div className="composition-legend">
                    {activeCourse.compositionSplit.map((part, idx) => (
                      <div key={idx} className="legend-item">
                        <span className={`legend-dot dot-${part.accent || 'primary'}`} aria-hidden="true" />
                        <span className="legend-pct">{part.percentage}%</span>
                        <span className="legend-label">{part.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="spotlight-tools-wrap">
                <span className="tools-label">Tools &amp; Stack Covered</span>
                <div className="tools-pills-list">
                  {activeCourse.tools.map((tool, idx) => (
                    <span key={idx} className="tool-pill">
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="spotlight-right-card">
              <div className="card-aside-panel">
                <div className="aside-panel-title">Target Career Roles</div>
                <ul className="career-roles-list">
                  {activeCourse.careerRoles.map((role, idx) => (
                    <li key={idx} className="career-role-item">
                      <CheckIcon size={14} className="check-icon-colored" aria-hidden="true" />
                      <span>{role}</span>
                    </li>
                  ))}
                </ul>

                <div className="spotlight-action-box">
                  <button
                    type="button"
                    className="btn-apply-spotlight"
                    onClick={() => onSelectCourseForApplication(activeCourse.slug)}
                  >
                    <span>Enquire About This Course</span>
                    <ArrowRightIcon size={15} aria-hidden="true" />
                  </button>
                  <p className="prereq-note">Prerequisites: {activeCourse.prerequisites}</p>
                </div>
              </div>
            </div>
          </div>

          <CourseCurriculumAccordion
            key={activeCourse.id}
            course={activeCourse}
            onApplyForCourse={onSelectCourseForApplication}
          />

          {activeCourse.projects && activeCourse.projects.length > 0 && (
            <div className="applied-projects-block">
              <div className="applied-block-header">
                <span className="section-kicker">Applied Learning</span>
                <h3 className="applied-heading">Three End-to-End Projects</h3>
                <p className="applied-sub">
                  Apply course concepts through practical business scenarios, from automated data foundations to deployed AI agents.
                </p>
              </div>

              <div className="projects-grid">
                {activeCourse.projects.map((proj) => (
                  <div key={proj.id} className="project-milestone-card">
                    <div className="project-card-top">
                      <span className="project-number-tag">{proj.number}</span>
                      <BriefcaseIcon size={16} className="project-card-icon" aria-hidden="true" />
                    </div>
                    <h4 className="project-card-title">{proj.title}</h4>
                    <p className="project-card-desc">{proj.description}</p>
                    <div className="project-tech-stack">
                      <span className="tech-stack-label">Technology stack</span>
                      <div className="tech-stack-pills">
                        {proj.techStack.map((tech, tIdx) => (
                          <span key={tIdx} className="tech-pill-mini">
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {(activeCourse.programHighlights || activeCourse.learningOutcomes) && (
                <div className="highlights-outcomes-grid">
                  {activeCourse.programHighlights && (
                    <div className="highlights-panel">
                      <h4 className="highlights-title">Program Highlights</h4>
                      <ul className="highlights-list">
                        {activeCourse.programHighlights.map((item, hIdx) => (
                          <li key={hIdx} className="highlight-list-item">
                            <CheckCircleIcon size={15} className="highlight-check-icon" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {activeCourse.learningOutcomes && (
                    <div className="outcomes-panel">
                      <div>
                        <h4 className="outcomes-title">Learning Outcomes</h4>
                        <p className="outcomes-body">{activeCourse.learningOutcomes}</p>
                      </div>
                      <button
                        type="button"
                        className="btn-outcomes-enquire"
                        onClick={() => onSelectCourseForApplication(activeCourse.slug)}
                      >
                        <span>Enquire About This Program</span>
                        <ArrowRightIcon size={15} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
