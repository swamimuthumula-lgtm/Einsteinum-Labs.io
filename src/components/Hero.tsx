import { COURSES_DATA } from '../data/coursesData';
import { ArrowRightIcon } from './Icons';

interface Props {
  activeCourseSlug: string;
  onExploreCourses: (courseSlug?: string) => void;
  onApplyNow: () => void;
}

const SHORT_NAMES: Record<string, string> = {
  'data-analyst': 'Data Analyst',
  'data-scientist': 'Data Scientist',
  snowflake: 'Snowflake AI',
};

export const Hero = ({
  activeCourseSlug,
  onExploreCourses,
  onApplyNow,
}: Props) => {
  const totalModules = COURSES_DATA.reduce((sum, c) => sum + c.modules.length, 0);
  const totalTopics = COURSES_DATA.reduce(
    (sum, c) => sum + c.modules.reduce((mSum, m) => mSum + m.topics.length, 0),
    0
  );

  const activeCourse =
    COURSES_DATA.find((c) => c.slug === activeCourseSlug) || COURSES_DATA[0];
  return (
    <section className="hero-section">
      <div className="hero-motion-layer" aria-hidden="true">
        <span className="hero-orb hero-orb-one" />
        <span className="hero-orb hero-orb-two" />
        <span className="hero-scan-line" />
      </div>
      <div className="section-container hero-container">
        <div className="hero-copy">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            Career-ready learning paths · 2025 edition
          </div>
          <h1 className="hero-headline">
            <span>Build practical skills.</span>
            <span>Step into your next role.</span>
          </h1>

          <p className="hero-subtext">
            Career-focused programs built around real tools, real projects, and the work modern data teams do every day.
          </p>

          <div className="hero-actions-group">
            <button
              type="button"
              className="btn-hero-primary"
              onClick={() => onExploreCourses(activeCourse.slug)}
            >
              <span>Explore the {SHORT_NAMES[activeCourse.slug]} path</span>
              <ArrowRightIcon size={16} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="btn-hero-secondary"
              onClick={onApplyNow}
            >
              <span>Talk to an advisor</span>
            </button>
          </div>

          <div className="hero-proof-row">
            <div className="hero-proof-item"><strong>{COURSES_DATA.length}</strong><span>career tracks</span></div>
            <div className="hero-proof-item"><strong>{totalModules}+</strong><span>guided modules</span></div>
            <div className="hero-proof-item"><strong>{totalTopics}+</strong><span>hands-on topics</span></div>
          </div>
          <p className="hero-note">Live cohorts · Flexible schedules · Mentor feedback</p>
        </div>

      </div>
    </section>
  );
};
