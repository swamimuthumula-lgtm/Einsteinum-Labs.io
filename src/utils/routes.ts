export const NAV_SECTIONS = [
  { id: 'courses-section', path: '/courses', label: 'Courses' },
  { id: 'curriculum-breakdown', path: '/syllabus', label: 'Syllabus' },
  { id: 'comparison', path: '/compare', label: 'Compare' },
  { id: 'faq', path: '/faq', label: 'FAQ' },
] as const;

export const EXTRA_ROUTES: Record<string, string> = {
  '/enquire': 'apply-section',
};

export function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function getSectionIdForPath(pathname: string): string | null {
  const path = normalizePath(pathname);
  const navMatch = NAV_SECTIONS.find((s) => s.path === path);
  if (navMatch) return navMatch.id;
  return EXTRA_ROUTES[path] ?? null;
}

export function getPathForSectionId(sectionId: string): string {
  if (!sectionId) return '/';
  const navMatch = NAV_SECTIONS.find((s) => s.id === sectionId);
  if (navMatch) return navMatch.path;
  const extraEntry = Object.entries(EXTRA_ROUTES).find(([, id]) => id === sectionId);
  return extraEntry ? extraEntry[0] : '/';
}

export function scrollToSectionId(sectionId: string | null, behavior: ScrollBehavior = 'smooth'): void {
  if (!sectionId) {
    window.scrollTo({ top: 0, behavior });
    return;
  }
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior });
  }
}

export function updateBrowserPath(path: string, replace = false): void {
  try {
    const url = new URL(window.location.href);
    url.pathname = normalizePath(path);
    url.hash = '';
    if (replace) {
      window.history.replaceState(null, '', url.toString());
    } else {
      window.history.pushState(null, '', url.toString());
    }
  } catch {
    // ignore history errors
  }
}
