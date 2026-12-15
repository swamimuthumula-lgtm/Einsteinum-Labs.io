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
      <div className="hero-ambient-layer" aria-hidden="true">
        <span className="ambient-orb orb-one"></span>
        <span className="ambient-orb orb-two"></span>
        <span className="ambient-orb orb-three"></span>
        <svg
          className="hero-bg-graphic"
          viewBox="0 0 1200 600"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="heroFlowLineA" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--track-da-primary)" stopOpacity="0" />
              <stop offset="45%" stopColor="var(--track-da-primary)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--track-sf-primary)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="heroFlowLineB" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--track-ds-primary)" stopOpacity="0" />
              <stop offset="55%" stopColor="var(--track-ds-primary)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--track-da-primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle cx="940" cy="290" r="240" stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="6 8" opacity="0.65" />
          <circle cx="940" cy="290" r="165" stroke="var(--brand-primary)" strokeWidth="1" opacity="0.22" />
          <circle cx="940" cy="290" r="325" stroke="var(--track-sf-primary)" strokeWidth="1" strokeDasharray="3 9" opacity="0.22" />
          <path d="M-40 430 C 260 350, 480 490, 790 360 C 960 288, 1080 210, 1260 245" stroke="url(#heroFlowLineA)" strokeWidth="1.75" />
          <path d="M-20 210 C 220 280, 490 120, 760 230 C 940 302, 1090 385, 1260 340" stroke="url(#heroFlowLineB)" strokeWidth="1.5" />
          <circle cx="760" cy="230" r="4.5" fill="var(--track-ds-primary)" opacity="0.35" />
          <circle cx="790" cy="360" r="5" fill="var(--track-da-primary)" opacity="0.38" />
          <circle cx="1090" cy="336" r="4.5" fill="var(--track-sf-primary)" opacity="0.4" />
        </svg>
      </div>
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
            <span className="directory-badge">3 Career Tracks</span>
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
            <div className="directory-trust-pills">
              <span className="directory-trust-pill">Cohort Live Sessions</span>
              <span className="directory-trust-pill">105 Inspectable Topics</span>
              <span className="directory-trust-pill">Portfolio Capstones</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
