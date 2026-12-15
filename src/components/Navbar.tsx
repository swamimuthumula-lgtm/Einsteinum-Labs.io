import { useState, useEffect, useRef } from 'react';
import { DatabaseIcon, ArrowRightIcon, CheckIcon, ChevronDownIcon } from './Icons';

export type ThemeOption = '1' | '2' | '3';

const THEMES: {
  id: ThemeOption;
  label: string;
  subtitle: string;
  title: string;
  bgSwatch: string;
  accentSwatch: string;
}[] = [
  {
    id: '1',
    label: 'Slate',
    subtitle: 'Sapphire & Crisp Blue',
    title: 'Slate & Sapphire Theme',
    bgSwatch: '#DCE7FA',
    accentSwatch: '#1D4ED8',
  },
  {
    id: '2',
    label: 'Sand',
    subtitle: 'Warm Sand & Emerald',
    title: 'Warm Sand & Emerald Theme',
    bgSwatch: '#EDE9DE',
    accentSwatch: '#0F5132',
  },
  {
    id: '3',
    label: 'Indigo',
    subtitle: 'Lavender & Indigo',
    title: 'Lavender & Indigo Theme',
    bgSwatch: '#DCDCF2',
    accentSwatch: '#4338CA',
  },
];

const PaletteSvg = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="13.5" cy="6.5" r=".6" fill="currentColor" />
    <circle cx="17.5" cy="10.5" r=".6" fill="currentColor" />
    <circle cx="8.5" cy="7.5" r=".6" fill="currentColor" />
    <circle cx="6.5" cy="12.5" r=".6" fill="currentColor" />
    <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
  </svg>
);

interface ThemePillsProps {
  activeTheme: ThemeOption;
  onSelect: (theme: ThemeOption) => void;
  ariaLabel: string;
}

const ThemePills = ({ activeTheme, onSelect, ariaLabel }: ThemePillsProps) => (
  <div className="theme-switcher" role="group" aria-label={ariaLabel}>
    <div className="theme-pills-track">
      {THEMES.map((item) => {
        const isActive = activeTheme === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-pressed={isActive}
            title={item.title}
            className={`theme-btn ${isActive ? 'is-active' : ''}`}
          >
            <span
              className="theme-swatch-dual"
              style={{ backgroundColor: item.bgSwatch }}
              aria-hidden="true"
            >
              <span
                className="theme-swatch-core"
                style={{ backgroundColor: item.accentSwatch }}
              />
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  </div>
);

const NAV_SECTIONS = [
  { id: 'courses-section', label: 'Courses' },
  { id: 'curriculum-breakdown', label: 'Syllabus' },
  { id: 'comparison', label: 'Compare' },
  { id: 'faq', label: 'FAQ' },
] as const;

interface Props {
  theme: ThemeOption;
  onThemeChange: (theme: ThemeOption) => void;
  onEnrollClick: () => void;
}

export const Navbar = ({ theme, onThemeChange, onEnrollClick }: Props) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('courses-section');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const activeThemeMeta = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  useEffect(() => {
    if (!themeMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setThemeMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setThemeMenuOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [themeMenuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const elements = NAV_SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.4] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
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
          {NAV_SECTIONS.map((section) => {
            const isActive = activeSection === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={isActive ? 'location' : undefined}
                className={`nav-link ${isActive ? 'is-active-nav' : ''}`}
              >
                {section.label}
              </a>
            );
          })}
        </nav>

        <div className="navbar-actions">
          <div className="theme-dropdown-wrap" ref={dropdownRef}>
            <button
              ref={triggerRef}
              type="button"
              className={`theme-icon-trigger ${themeMenuOpen ? 'is-open' : ''}`}
              onClick={() => setThemeMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={themeMenuOpen}
              aria-label={`Change color theme (current: ${activeThemeMeta.label})`}
              title={`Appearance: ${activeThemeMeta.title}`}
            >
              <PaletteSvg />
              <span
                className="theme-swatch-dual"
                style={{ backgroundColor: activeThemeMeta.bgSwatch }}
                aria-hidden="true"
              >
                <span
                  className="theme-swatch-core"
                  style={{ backgroundColor: activeThemeMeta.accentSwatch }}
                />
              </span>
              <ChevronDownIcon size={12} className="theme-trigger-chevron" aria-hidden="true" />
            </button>

            {themeMenuOpen && (
              <div
                className="theme-popover"
                role="menu"
                aria-label="Choose appearance palette"
              >
                <div className="theme-popover-header">Appearance Theme</div>
                <div className="theme-popover-list">
                  {THEMES.map((item) => {
                    const isActive = theme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isActive}
                        className={`theme-popover-item ${isActive ? 'is-active' : ''}`}
                        onClick={() => {
                          onThemeChange(item.id);
                          setThemeMenuOpen(false);
                        }}
                      >
                        <span
                          className="theme-preview-swatch"
                          style={{ backgroundColor: item.bgSwatch }}
                          aria-hidden="true"
                        >
                          <span
                            className="theme-preview-accent"
                            style={{ backgroundColor: item.accentSwatch }}
                          />
                        </span>
                        <span className="theme-popover-copy">
                          <span className="theme-popover-name">{item.label}</span>
                          <span className="theme-popover-sub">{item.subtitle}</span>
                        </span>
                        {isActive && (
                          <CheckIcon size={15} className="theme-popover-check" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn-nav-primary"
            onClick={onEnrollClick}
          >
            <span>Enquire Now</span>
            <ArrowRightIcon size={14} aria-hidden="true" />
          </button>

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
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="mobile-menu-drawer">
          <div className="mobile-theme-row">
            <span className="mobile-theme-label">Palette</span>
            <ThemePills
              activeTheme={theme}
              onSelect={onThemeChange}
              ariaLabel="Mobile color theme switcher"
            />
          </div>

          {NAV_SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              aria-current={activeSection === section.id ? 'location' : undefined}
              className={`mobile-link ${activeSection === section.id ? 'is-active-nav' : ''}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {section.label}
            </a>
          ))}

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
      )}
    </header>
  );
};
