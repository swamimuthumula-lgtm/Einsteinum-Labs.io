import { useState, useEffect, useCallback } from 'react';
import { Navbar, type ThemeOption } from './components/Navbar';
import { Hero } from './components/Hero';
import { CoursesSection } from './components/CoursesSection';
import { ComparisonTable } from './components/ComparisonTable';
import { LeadCaptureForm } from './components/LeadCaptureForm';
import { FAQSection } from './components/FAQSection';
import { Footer } from './components/Footer';
import {
  getPathForSectionId,
  getSectionIdForPath,
  normalizePath,
  scrollToSectionId,
  updateBrowserPath,
} from './utils/routes';
import './App.css';

const VALID_TRACKS = new Set(['data-analyst', 'data-scientist', 'snowflake']);

const THEME_META_COLORS: Record<ThemeOption, string> = {
  '1': '#0B1F4B',
  '2': '#080C14',
  '3': '#0C3529',
};

function getInitialTrack(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const track = params.get('track');
    if (track && VALID_TRACKS.has(track)) {
      return track;
    }
  } catch {
    // ignore URL access errors
  }
  return 'snowflake';
}

export function App() {
  const [theme, setTheme] = useState<ThemeOption>(() => {
    try {
      const saved = localStorage.getItem('einsteinumlabs_theme');
      if (saved === '1' || saved === '2' || saved === '3') return saved;
    } catch {
      // ignore storage errors
    }
    return '1';
  });

  const [activeCourseTab, setActiveCourseTab] = useState<string>(getInitialTrack);
  const [selectedCourseForForm, setSelectedCourseForForm] = useState<string>(getInitialTrack);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META_COLORS[theme]);
    }
    try {
      localStorage.setItem('einsteinumlabs_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('track', activeCourseTab);
      url.hash = '';
      window.history.replaceState(null, '', url.toString());
    } catch {
      // ignore history errors
    }
  }, [activeCourseTab]);

  useEffect(() => {
    const syncToCurrentPath = (behavior: ScrollBehavior) => {
      const hashId = window.location.hash ? window.location.hash.slice(1) : '';
      if (hashId) {
        const cleanPath = getPathForSectionId(hashId);
        updateBrowserPath(cleanPath, true);
        scrollToSectionId(hashId, behavior);
        return;
      }
      const sectionId = getSectionIdForPath(window.location.pathname);
      if (sectionId) {
        window.dispatchEvent(new CustomEvent('app:navigate', { detail: sectionId }));
        scrollToSectionId(sectionId, behavior);
      } else if (normalizePath(window.location.pathname) === '/') {
        window.dispatchEvent(new CustomEvent('app:navigate', { detail: '' }));
        scrollToSectionId(null, behavior);
      }
    };

    syncToCurrentPath('auto');

    const handlePopState = () => {
      syncToCurrentPath('smooth');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToSection = useCallback((sectionId: string | null) => {
    const targetPath = sectionId ? getPathForSectionId(sectionId) : '/';
    updateBrowserPath(targetPath);
    window.dispatchEvent(new CustomEvent('app:navigate', { detail: sectionId ?? '' }));
    scrollToSectionId(sectionId, 'smooth');
  }, []);

  const handleExploreCourses = (courseSlug?: string) => {
    if (courseSlug && VALID_TRACKS.has(courseSlug)) {
      setActiveCourseTab(courseSlug);
    }
    navigateToSection('courses-section');
  };

  const handleApplyForCourse = (courseSlug: string) => {
    if (VALID_TRACKS.has(courseSlug)) {
      setActiveCourseTab(courseSlug);
    }
    setSelectedCourseForForm(courseSlug);
    navigateToSection('apply-section');
  };

  return (
    <div className="saas-app-wrapper">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar
        theme={theme}
        onThemeChange={setTheme}
        onNavigate={navigateToSection}
        onEnrollClick={() => navigateToSection('apply-section')}
      />

      <main id="main-content" tabIndex={-1}>
        <Hero
          activeCourseSlug={activeCourseTab}
          onSelectCourse={setActiveCourseTab}
          onExploreCourses={handleExploreCourses}
          onApplyNow={() => handleApplyForCourse(activeCourseTab)}
        />

        <CoursesSection
          selectedCourseSlug={activeCourseTab}
          onActiveCourseChange={setActiveCourseTab}
          onSelectCourseForApplication={handleApplyForCourse}
        />

        <ComparisonTable
          activeCourseSlug={activeCourseTab}
          onSelectTrack={handleApplyForCourse}
        />

        <LeadCaptureForm
          selectedCourseSlug={selectedCourseForForm}
          onCourseChange={(slug) => setSelectedCourseForForm(slug)}
        />

        <FAQSection />
      </main>

      <Footer
        onSelectCourse={handleExploreCourses}
        onNavigate={navigateToSection}
      />
    </div>
  );
}

export default App;
