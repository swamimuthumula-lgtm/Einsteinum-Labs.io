import { DatabaseIcon } from './Icons';

interface Props {
  onSelectCourse?: (courseSlug: string) => void;
  onNavigate?: (sectionId: string | null) => void;
}

export const Footer = ({ onSelectCourse, onNavigate }: Props) => {
  const handleTrackLink = (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (onSelectCourse) {
      e.preventDefault();
      onSelectCourse(slug);
    }
  };

  const handleSectionLink = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(sectionId);
    }
  };

  return (
    <footer className="saas-footer">
      <div className="section-container footer-container">
        <div className="footer-top">
          <div className="footer-brand-col">
            <div className="footer-logo">
              <div className="logo-icon-box">
                <DatabaseIcon size={16} aria-hidden="true" />
              </div>
              <span className="footer-brand-name">EinsteinumLabs.io</span>
            </div>
            <p className="footer-bio">
              Structured training programs in Data Analytics, Data Science, and Snowflake Data &amp; AI Engineering.
            </p>
          </div>

          <div className="footer-links-col">
            <h2 className="footer-heading">Courses</h2>
            <ul className="footer-list">
              <li>
                <a href="/courses?track=data-analyst" onClick={(e) => handleTrackLink(e, 'data-analyst')}>
                  Data Analyst
                </a>
              </li>
              <li>
                <a href="/courses?track=data-scientist" onClick={(e) => handleTrackLink(e, 'data-scientist')}>
                  Data Scientist &amp; AI
                </a>
              </li>
              <li>
                <a href="/courses?track=snowflake" onClick={(e) => handleTrackLink(e, 'snowflake')}>
                  Snowflake Data &amp; AI
                </a>
              </li>
              <li>
                <a href="/compare" onClick={(e) => handleSectionLink(e, 'comparison')}>
                  Compare courses
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h2 className="footer-heading">Curriculum</h2>
            <ul className="footer-list">
              <li>
                <a href="/syllabus" onClick={(e) => handleSectionLink(e, 'curriculum-breakdown')}>
                  Topic explorer
                </a>
              </li>
              <li>
                <a href="/courses" onClick={(e) => handleSectionLink(e, 'courses-section')}>
                  Projects &amp; labs
                </a>
              </li>
              <li>
                <a href="/faq" onClick={(e) => handleSectionLink(e, 'faq')}>
                  Common questions
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h2 className="footer-heading">Admissions</h2>
            <ul className="footer-list">
              <li>
                <a href="/enquire" onClick={(e) => handleSectionLink(e, 'apply-section')}>
                  Enquiry form
                </a>
              </li>
              <li><a href="mailto:admissions@einsteinumlabs.io">admissions@einsteinumlabs.io</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} EinsteinumLabs.io. All rights reserved.</p>
          <div className="footer-bottom-links">
            <a href="/courses" onClick={(e) => handleSectionLink(e, 'courses-section')}>Courses</a>
            <span aria-hidden="true">&middot;</span>
            <a href="/enquire" onClick={(e) => handleSectionLink(e, 'apply-section')}>Enquire</a>
            <span aria-hidden="true">&middot;</span>
            <a href="/faq" onClick={(e) => handleSectionLink(e, 'faq')}>FAQ</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
