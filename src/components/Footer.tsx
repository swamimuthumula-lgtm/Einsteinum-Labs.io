import { DatabaseIcon } from './Icons';

interface Props {
  onSelectCourse?: (courseSlug: string) => void;
}

export const Footer = ({ onSelectCourse }: Props) => {
  const handleTrackLink = (e: React.MouseEvent<HTMLAnchorElement>, slug: string) => {
    if (onSelectCourse) {
      e.preventDefault();
      onSelectCourse(slug);
    }
  };

  return (
    <footer className="saas-footer">
      <div className="section-container footer-container">
        <div className="footer-top">
          <div className="footer-brand-col">
            <div className="footer-logo">
              <div className="logo-icon-box">
                <DatabaseIcon size={18} aria-hidden="true" />
              </div>
              <span className="footer-brand-name">EinsteinumLabs.io</span>
            </div>
            <p className="footer-bio">
              Structured training programs in Data Analytics, Data Science, and Snowflake Data &amp; AI Engineering.
            </p>
          </div>

          <div className="footer-links-col">
            <h4 className="footer-heading">Courses</h4>
            <ul className="footer-list">
              <li>
                <a href="#courses-section" onClick={(e) => handleTrackLink(e, 'data-analyst')}>
                  Data Analyst
                </a>
              </li>
              <li>
                <a href="#courses-section" onClick={(e) => handleTrackLink(e, 'data-scientist')}>
                  Data Scientist &amp; AI
                </a>
              </li>
              <li>
                <a href="#courses-section" onClick={(e) => handleTrackLink(e, 'snowflake')}>
                  Snowflake Data &amp; AI
                </a>
              </li>
              <li><a href="#comparison">Compare Courses</a></li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4 className="footer-heading">Curriculum</h4>
            <ul className="footer-list">
              <li><a href="#curriculum-breakdown">Topic Explorer</a></li>
              <li><a href="#courses-section">Projects &amp; Labs</a></li>
              <li><a href="#faq">Common Questions</a></li>
            </ul>
          </div>

          <div className="footer-links-col">
            <h4 className="footer-heading">Admissions</h4>
            <ul className="footer-list">
              <li><a href="#apply-section">Enquiry Form</a></li>
              <li><a href="mailto:admissions@einsteinumlabs.io">admissions@einsteinumlabs.io</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} EinsteinumLabs.io. All rights reserved.</p>
          <div className="footer-bottom-links">
            <a href="#courses-section">Courses</a>
            <span aria-hidden="true">&bull;</span>
            <a href="#apply-section">Enquire</a>
            <span aria-hidden="true">&bull;</span>
            <a href="#faq">FAQ</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
