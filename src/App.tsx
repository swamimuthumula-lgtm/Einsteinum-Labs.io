import { useState, useEffect } from 'react';
import { Navbar, type ThemeOption } from './components/Navbar';
import { Hero } from './components/Hero';
import { CoursesSection } from './components/CoursesSection';
import { ComparisonTable } from './components/ComparisonTable';
import { LeadCaptureForm } from './components/LeadCaptureForm';
import { FAQSection } from './components/FAQSection';
import { Footer } from './components/Footer';
import './App.css';

export function App() {
  const [theme, setTheme] = useState<ThemeOption>(() => {
    try {
      const saved = localStorage.getItem('einsteinumlabs_theme');
      if (saved === '1' || saved === '2' || saved === '3') return saved;
    } catch {
      // ignore
    }
    return '1';
  });

  const [activeCourseTab, setActiveCourseTab] = useState<string>('data-analyst');
  const [selectedCourseForForm, setSelectedCourseForForm] = useState<string>('data-analyst');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('einsteinumlabs_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleExploreCourses = (courseSlug?: string) => {
    if (courseSlug) {
      setActiveCourseTab(courseSlug);
    }
    scrollToSection('courses-section');
  };

  const handleApplyForCourse = (courseSlug: string) => {
    if (courseSlug === 'data-analyst' || courseSlug === 'data-scientist' || courseSlug === 'snowflake') {
      setActiveCourseTab(courseSlug);
    }
    setSelectedCourseForForm(courseSlug);
    scrollToSection('apply-section');
  };

  return (
    <div className="saas-app-wrapper">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar
        theme={theme}
        onThemeChange={setTheme}
        onEnrollClick={() => scrollToSection('apply-section')}
      />

      <main id="main-content" tabIndex={-1}>
        <Hero
          onExploreCourses={handleExploreCourses}
          onApplyNow={() => scrollToSection('apply-section')}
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

      <Footer onSelectCourse={handleExploreCourses} />
    </div>
  );
}

export default App;
