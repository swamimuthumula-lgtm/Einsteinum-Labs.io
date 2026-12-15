import { useState, useEffect } from 'react';
import { DatabaseIcon, ArrowRightIcon } from './Icons';

export type ThemeOption = '1' | '2' | '3';

const THEMES: { id: ThemeOption; label: string; title: string; swatch: string }[] = [
  { id: '1', label: '1', title: 'Theme 1: Slate & Sapphire', swatch: '#1D4ED8' },
  { id: '2', label: '2', title: 'Theme 2: Warm Alabaster & Emerald', swatch: '#0F5132' },
  { id: '3', label: '3', title: 'Theme 3: Platinum & Midnight Indigo', swatch: '#4338CA' },
];

interface Props {
  theme: ThemeOption;
  onThemeChange: (theme: ThemeOption) => void;
  onEnrollClick: () => void;
}

export const Navbar = ({ theme, onThemeChange, onEnrollClick }: Props) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`navbar-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="navbar-container">
        <a href="#" className="brand-logo">
          <div className="logo-icon-box">
            <DatabaseIcon size={18} className="logo-icon" aria-hidden="true" />
          </div>
          <div className="logo-text-box">
            <span className="brand-name">EinsteinumLabs.io</span>
          </div>
        </a>

        <nav className="desktop-nav" aria-label="Primary navigation">
          <a href="#courses-section" className="nav-link">Courses</a>
          <a href="#curriculum-breakdown" className="nav-link">Syllabus</a>
          <a href="#comparison" className="nav-link">Compare</a>
          <a href="#faq" className="nav-link">FAQ</a>
        </nav>

        <div className="navbar-actions">
          {/*  <div className="theme-switcher" role="group" aria-label="Color theme switcher">
            <span className="theme-switcher-label">Theme</span>
            {THEMES.map((item) => {
              const isActive = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onThemeChange(item.id)}
                  aria-pressed={isActive}
                  title={item.title}
                  className={`theme-btn ${isActive ? 'is-active' : ''}`}
                >
                  <span
                    className="theme-swatch"
                    style={{ backgroundColor: item.swatch }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div> */}

          <button
            type="button"
            className="btn-nav-primary"
            onClick={onEnrollClick}
          >
            <span>Enquire Now</span>
            <ArrowRightIcon size={14} aria-hidden="true" />
          </button>
          {/* 
          <button
            type="button"
            className="mobile-hamburger-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
          >
            <span className={`bar ${mobileMenuOpen ? 'bar-1-open' : ''}`}></span>
            <span className={`bar ${mobileMenuOpen ? 'bar-2-open' : ''}`}></span>
            <span className={`bar ${mobileMenuOpen ? 'bar-3-open' : ''}`}></span>
          </button> */}
        </div>
      </div>

      {
        mobileMenuOpen && (
          <div className="mobile-menu-drawer">
            <div className="mobile-theme-row">
              <span className="mobile-theme-label">Color Theme</span>
              <div className="theme-switcher" role="group" aria-label="Mobile color theme switcher">
                {THEMES.map((item) => {
                  const isActive = theme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onThemeChange(item.id)}
                      aria-pressed={isActive}
                      title={item.title}
                      className={`theme-btn ${isActive ? 'is-active' : ''}`}
                    >
                      <span
                        className="theme-swatch"
                        style={{ backgroundColor: item.swatch }}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <a
              href="#courses-section"
              className="mobile-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Courses
            </a>
            <a
              href="#curriculum-breakdown"
              className="mobile-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Syllabus
            </a>
            <a
              href="#comparison"
              className="mobile-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              Compare
            </a>
            <a
              href="#faq"
              className="mobile-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              FAQ
            </a>
            <div className="mobile-cta-wrap">
              <button
                type="button"
                className="btn-mobile-enroll"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onEnrollClick();
                }}
              >
                Enquire Now &rarr;
              </button>
            </div>
          </div>
        )
      }
    </header >
  );
};
