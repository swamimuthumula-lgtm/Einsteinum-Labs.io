import { useState, useEffect, useRef } from 'react';
import {
  DatabaseIcon,
  ArrowRightIcon,
  // CheckIcon,
  // ChevronDownIcon,
  // PaletteIcon,
} from './Icons';
import {
  NAV_SECTIONS,
  getPathForSectionId,
  getSectionIdForPath,
  updateBrowserPath,
} from '../utils/routes';

export type ThemeOption = '1' | '2' | '3';

/* Theme switcher UI commented out — uncomment below alongside JSX blocks to re-enable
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
      label: 'Cobalt',
      subtitle: 'Prussian navy & vellum',
      title: 'Deep Cobalt Press theme',
      bgSwatch: '#0F2557',
      accentSwatch: '#F59E0B',
    },
    {
      id: '2',
      label: 'Obsidian',
      subtitle: 'Midnight lab & sky',
      title: 'Obsidian Dark & Sky theme',
      bgSwatch: '#090D16',
      accentSwatch: '#38BDF8',
    },
    {
      id: '3',
      label: 'Pine',
      subtitle: 'Forest press & linen',
      title: 'Pine & Warm Linen theme',
      bgSwatch: '#0D3B2E',
      accentSwatch: '#F59E0B',
    },
  ];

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
*/

interface Props {
  theme: ThemeOption;
  onThemeChange: (theme: ThemeOption) => void;
  onNavigate: (sectionId: string | null) => void;
  onEnrollClick: () => void;
}

export const Navbar = ({ onNavigate, onEnrollClick }: Props) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>(() => {
    return getSectionIdForPath(window.location.pathname) ?? '';
  });
  // const dropdownRef = useRef<HTMLDivElement>(null);
  // const triggerRef = useRef<HTMLButtonElement>(null);
  const manualLockUntilRef = useRef<number>(0);

  // const activeThemeMeta = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string | null) => {
    e.preventDefault();
    setActiveSection(sectionId ?? '');
    manualLockUntilRef.current = Date.now() + 750;
    onNavigate(sectionId);
  };

  /*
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
  */

  useEffect(() => {
    const handleProgrammaticNavigate = (event: Event) => {
      const sectionId = (event as CustomEvent<string>).detail ?? '';
      setActiveSection(sectionId);
      manualLockUntilRef.current = Date.now() + 750;
    };

    const SPY_SECTIONS = [
      ...NAV_SECTIONS,
      { id: 'apply-section', path: '/enquire', label: 'Enquire' },
    ];

    const updateActiveFromScroll = (syncUrl = true) => {
      setScrolled(window.scrollY > 12);

      if (Date.now() < manualLockUntilRef.current) {
        return;
      }

      const activationLine = 150;
      const reachedBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;

      if (reachedBottom) {
        const lastSection = NAV_SECTIONS[NAV_SECTIONS.length - 1];
        setActiveSection(lastSection.id);
        if (syncUrl) {
          updateBrowserPath(lastSection.path, true);
        }
        return;
      }

      let current = '';
      for (const section of SPY_SECTIONS) {
        const el = document.getElementById(section.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= activationLine) {
          current = section.id;
        }
      }
      setActiveSection(current);
      if (syncUrl) {
        updateBrowserPath(getPathForSectionId(current), true);
      }
    };

    const handleScrollOrResize = () => updateActiveFromScroll(true);

    updateActiveFromScroll(false);
    window.addEventListener('app:navigate', handleProgrammaticNavigate);
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener('app:navigate', handleProgrammaticNavigate);
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  return (
    <header className={`navbar-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="navbar-container">
        <a href="/" className="brand-logo" onClick={(e) => handleNavClick(e, null)}>
          <div className="logo-icon-box">
            <DatabaseIcon size={16} className="logo-icon" aria-hidden="true" />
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
                href={section.path}
                aria-current={isActive ? 'location' : undefined}
                className={`nav-link ${isActive ? 'is-active-nav' : ''}`}
                onClick={(e) => handleNavClick(e, section.id)}
              >
                {section.label}
              </a>
            );
          })}
        </nav>

        <div className="navbar-actions">
          {/* Theme switch button commented out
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
              <PaletteIcon size={16} aria-hidden="true" />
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
              <ChevronDownIcon size={14} className="theme-trigger-chevron" aria-hidden="true" />
            </button>

            {themeMenuOpen && (
              <div
                className="theme-popover"
                role="menu"
                aria-label="Choose appearance palette"
              >
                <div className="theme-popover-header">Appearance theme</div>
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
                          <CheckIcon size={16} className="theme-popover-check" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          */}

          <button
            type="button"
            className="btn-nav-primary"
            onClick={onEnrollClick}
          >
            <span>Enquire now</span>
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
          {/* Mobile theme switcher commented out
          <div className="mobile-theme-row">
            <span className="mobile-theme-label">Theme</span>
            <ThemePills
              activeTheme={theme}
              onSelect={onThemeChange}
              ariaLabel="Mobile color theme switcher"
            />
          </div>
          */}

          {NAV_SECTIONS.map((section) => (
            <a
              key={section.id}
              href={section.path}
              aria-current={activeSection === section.id ? 'location' : undefined}
              className={`mobile-link ${activeSection === section.id ? 'is-active-nav' : ''}`}
              onClick={(e) => {
                handleNavClick(e, section.id);
                setMobileMenuOpen(false);
              }}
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
              <span>Enquire now</span>
              <ArrowRightIcon size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
