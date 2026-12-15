import {
  ArrowRightIcon,
  DatabaseIcon,
  BrainIcon,
  CloudIcon,
} from './Icons';

interface Props {
  onExploreCourses: (courseSlug?: string) => void;
  onApplyNow: () => void;
}

export const Hero = ({ onExploreCourses, onApplyNow }: Props) => {
  return (
    <section className="hero-section">
      <div className="section-container hero-container">
        <div className="hero-copy">
          <div className="hero-kicker">
            <span className="kicker-dot" aria-hidden="true"></span>
            <span>Career Training Programs</span>
          </div>

          <h1 className="hero-headline">
            Practical training in Data Analytics, Data Science, and Snowflake AI.
          </h1>

          <p className="hero-subtext">
            Inspect every module, topic, and hands-on project before enrolling. Compare all three
            specializations side by side and submit your enquiry in under a minute.
          </p>

          <div className="hero-actions-group">
            <button
              type="button"
              className="btn-hero-primary"
              onClick={() => onExploreCourses()}
            >
              <span>Browse Courses</span>
              <ArrowRightIcon size={16} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="btn-hero-secondary"
              onClick={onApplyNow}
            >
              <span>Submit Enquiry</span>
            </button>
          </div>

          <div className="hero-metrics-bar">
            <div className="hero-metric">
              <strong>3</strong>
              <span>Specialized Tracks</span>
            </div>
            <div className="hero-metric-sep" aria-hidden="true"></div>
            <div className="hero-metric">
              <strong>24</strong>
              <span>Structured Modules</span>
            </div>
            <div className="hero-metric-sep" aria-hidden="true"></div>
            <div className="hero-metric">
              <strong>105</strong>
              <span>Expandable Topics</span>
            </div>
          </div>
        </div>

        <div className="hero-directory-card">
          <div className="directory-header">
            <span className="directory-title">Course Directory</span>
            <span className="directory-badge">Select a track</span>
          </div>

          <div className="hero-tracks-list">
            <button
              type="button"
              className="directory-row"
              onClick={() => onExploreCourses('data-analyst')}
            >
              <span className="directory-icon icon-blue">
                <DatabaseIcon size={18} aria-hidden="true" />
              </span>
              <span className="directory-info">
                <span className="directory-name">Data Analyst</span>
                <span className="directory-tools">SQL, Power BI, Tableau, Python &amp; DAX</span>
              </span>
              <span className="directory-meta">
                <span className="directory-duration">6 Modules &bull; 12 Wks</span>
                <ArrowRightIcon size={15} className="directory-arrow" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              className="directory-row"
              onClick={() => onExploreCourses('data-scientist')}
            >
              <span className="directory-icon icon-purple">
                <BrainIcon size={18} aria-hidden="true" />
              </span>
              <span className="directory-info">
                <span className="directory-name">Data Scientist &amp; AI</span>
                <span className="directory-tools">PyTorch, ML, Transformers &amp; MLOps</span>
              </span>
              <span className="directory-meta">
                <span className="directory-duration">6 Modules &bull; 16 Wks</span>
                <ArrowRightIcon size={15} className="directory-arrow" aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              className="directory-row"
              onClick={() => onExploreCourses('snowflake')}
            >
              <span className="directory-icon icon-cyan">
                <CloudIcon size={18} aria-hidden="true" />
              </span>
              <span className="directory-info">
                <span className="directory-name">Snowflake Data &amp; AI Engineering</span>
                <span className="directory-tools">Snowpark, Cortex AI, RAG, Agents &amp; MCP</span>
              </span>
              <span className="directory-meta">
                <span className="directory-duration">12 Modules &bull; 3 Projects</span>
                <ArrowRightIcon size={15} className="directory-arrow" aria-hidden="true" />
              </span>
            </button>
          </div>

          <div className="directory-footer">
            <span>Click any track to inspect its full expandable syllabus below.</span>
          </div>
        </div>
      </div>
    </section>
  );
};
