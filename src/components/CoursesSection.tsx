import { useState } from 'react';
import { COURSES_DATA } from '../data/coursesData';
import { CourseCurriculumAccordion } from './CourseCurriculumAccordion';
import { CurriculumRoadmap } from './CurriculumRoadmap';
import {
  DatabaseIcon,
  BrainIcon,
  CloudIcon,
  ArrowRightIcon,
  CheckIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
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
  const [localSlug, setLocalSlug] = useState<string>('snowflake');
  const [mobileDossierOpen, setMobileDossierOpen] = useState(false);
  const activeCourseSlug = selectedCourseSlug ?? localSlug;

  const handleSelectCourseCard = (slug: string) => {
    setLocalSlug(slug);
    onActiveCourseChange?.(slug);
  };

  const activeCourse =
    COURSES_DATA.find((c) => c.slug === activeCourseSlug) || COURSES_DATA[0];

  const getCourseIcon = (slug: string) => {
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
    <section id="courses-section" className="courses-section">
      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">Curriculum workbench</h2>
          <p className="section-subtitle">
            Switch tracks on the left to inspect prerequisites, target job roles, every module, and hands-on lab deliverables.
          </p>
        </div>

        <CurriculumRoadmap course={activeCourse} />

        <div className="workbench-layout">
          <aside className="workbench-sidebar" aria-label="Course selector and track dossier">
            <div className="workbench-track-list" role="group" aria-label="Select a course">
              {COURSES_DATA.map((course) => {
                const isActive = course.slug === activeCourseSlug;
                const totalTopics = course.modules.reduce((acc, m) => acc + m.topics.length, 0);

                return (
                  <button
                    key={course.id}
                    type="button"
                    className={`workbench-track-btn ${isActive ? 'is-active' : ''}`}
                    onClick={() => handleSelectCourseCard(course.slug)}
                    aria-pressed={isActive}
                    style={
                      isActive
                        ? {
                            backgroundColor: course.colorScheme.chipBg,
                            borderColor: course.colorScheme.border,
                          }
                        : undefined
                    }
                  >
                    <span className="wb-track-row-top">
                      <span
                        className="wb-track-icon"
                        style={{ color: course.colorScheme.chipText }}
                      >
                        {getCourseIcon(course.slug)}
                      </span>
                      <span className="wb-track-name">{course.title}</span>
                      {isActive && (
                        <CheckIcon
                          size={15}
                          className="wb-track-check"
                          style={{ color: course.colorScheme.chipText }}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="wb-track-meta">
                      {course.modules.length} modules &middot; {totalTopics} topics &middot; {course.duration}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className={`workbench-dossier ${mobileDossierOpen ? 'is-mobile-open' : ''}`}>
              <button
                type="button"
                className="mobile-dossier-toggle"
                aria-expanded={mobileDossierOpen}
                onClick={() => setMobileDossierOpen((prev) => !prev)}
              >
                <span className="mobile-dossier-toggle-text">
                  Track overview, roles &amp; prerequisites
                </span>
                {mobileDossierOpen ? (
                  <ChevronUpIcon size={16} aria-hidden="true" />
                ) : (
                  <ChevronDownIcon size={16} aria-hidden="true" />
                )}
              </button>

              <div className="workbench-dossier-content">
                <div className="monograph-meta-line">
                <span
                  className="monograph-badge"
                  style={{
                    backgroundColor: activeCourse.colorScheme.chipBg,
                    color: activeCourse.colorScheme.chipText,
                  }}
                >
                  {activeCourse.badge}
                </span>
                <span className="monograph-level">{activeCourse.level}</span>
              </div>

              <h3 className="dossier-title">{activeCourse.title}</h3>
              {activeCourse.subtitle && (
                <p className="dossier-subtitle">{activeCourse.subtitle}</p>
              )}
              <p className="dossier-overview">{activeCourse.overview}</p>

              {activeCourse.compositionSplit && activeCourse.compositionSplit.length > 0 && (
                <div className="composition-split-wrap" aria-label="Course focus split">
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

              <div className="dossier-block">
                <div className="dossier-block-label">Tools and stack</div>
                <div className="tools-pills-list">
                  {activeCourse.tools.map((tool, idx) => (
                    <span key={idx} className="tool-pill">
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              <div className="dossier-block">
                <div className="dossier-block-label">Target career roles</div>
                <ul className="career-roles-list">
                  {activeCourse.careerRoles.map((role, idx) => (
                    <li key={idx} className="career-role-item">
                      <CheckIcon size={14} className="check-icon-colored" aria-hidden="true" />
                      <span>{role}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="dossier-cta-block">
                <button
                  type="button"
                  className="btn-apply-spotlight"
                  onClick={() => onSelectCourseForApplication(activeCourse.slug)}
                >
                  <span>Enquire about this track</span>
                  <ArrowRightIcon size={15} aria-hidden="true" />
                </button>
                <p className="prereq-note">Prerequisites: {activeCourse.prerequisites}</p>
              </div>
              </div>
            </div>
          </aside>

          <div className="workbench-main">
            <CourseCurriculumAccordion
              key={activeCourse.id}
              course={activeCourse}
              onApplyForCourse={onSelectCourseForApplication}
            />

            {activeCourse.projects && activeCourse.projects.length > 0 && (
              <div className="applied-projects-block">
                <div className="applied-block-header">
                  <h3 className="applied-heading">Three end-to-end capstone projects</h3>
                  <p className="applied-sub">
                    Apply course concepts across realistic business scenarios, from automated data foundations to deployed AI agents.
                  </p>
                </div>

                <div className="projects-ledger">
                  {activeCourse.projects.map((proj) => (
                    <article key={proj.id} className="project-ledger-col">
                      <span className="project-number-tag">{proj.number}</span>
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
                    </article>
                  ))}
                </div>

                {(activeCourse.programHighlights || activeCourse.learningOutcomes) && (
                  <div className="highlights-outcomes-grid">
                    {activeCourse.programHighlights && (
                      <div className="highlights-panel">
                        <h4 className="highlights-title">Program highlights</h4>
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
                          <h4 className="outcomes-title">Learning outcomes</h4>
                          <p className="outcomes-body">{activeCourse.learningOutcomes}</p>
                        </div>
                        <button
                          type="button"
                          className="btn-outcomes-enquire"
                          onClick={() => onSelectCourseForApplication(activeCourse.slug)}
                        >
                          <span>Enquire about this program</span>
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
      </div>
    </section>
  );
};
