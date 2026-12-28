import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CustomUser } from '../lib/customAuth';
import {
  IconBook,
  IconChevronDown,
  IconChevronRight,
  IconClose,
  IconLogOut,
  IconMenu,
  IconOverview,
  IconTerminal,
  IconUpload,
  IconUsers,
} from './PortalIcons';

export type PortalView =
  | 'dashboard'
  | 'course'
  | 'sql-practice'
  | 'python-practice'
  | 'submissions'
  | 'admin';

type PortalShellProps = {
  user: CustomUser;
  activeView: PortalView;
  onNavigate: (view: PortalView) => void;
  onSignOut: () => void;
  topbarTitle?: string;
  sidebarContent?: ReactNode;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  children: ReactNode;
};

const VIEW_META: Record<PortalView, { group: string; label: string }> = {
  dashboard: { group: 'Workspace', label: 'Overview' },
  course: { group: 'Workspace', label: 'My course' },
  'sql-practice': { group: 'Workspace', label: 'Practice lab' },
  'python-practice': { group: 'Workspace', label: 'Practice lab' },
  submissions: { group: 'Workspace', label: 'Submissions' },
  admin: { group: 'Administration', label: 'Admin requests' },
};

function getInitials(user: CustomUser): string {
  const source = (user.full_name || user.email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export function PortalShell({
  user,
  activeView,
  onNavigate,
  onSignOut,
  topbarTitle,
  sidebarContent,
  sidebarCollapsed = false,
  onToggleSidebar,
  children,
}: PortalShellProps) {
  const isAdmin = user.role === 'admin';
  const displayName = user.full_name?.trim() || user.email;
  const isCourseMode = Boolean(sidebarContent);
  const meta = VIEW_META[activeView];
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const navigateAndClose = (view: PortalView) => {
    setDrawerOpen(false);
    onNavigate(view);
  };

  useEffect(() => {
    if (!menuOpen && !drawerOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen, menuOpen]);

  return (
    <div className={`portal-shell${sidebarCollapsed ? ' is-sidebar-collapsed' : ''}`}>
      {drawerOpen && (
        <div
          className="portal-drawer-backdrop"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside
        className={`portal-sidebar ${isCourseMode ? 'is-course-mode' : ''} ${drawerOpen ? 'is-drawer-open' : ''}`}
        aria-label={isCourseMode ? 'Course curriculum' : 'Portal navigation'}
      >
        <div className="portal-sidebar-brand">
          <a className="portal-brand" href="#portal" onClick={() => setDrawerOpen(false)}>
            <span className="portal-brand-mark">E</span>
            <span className="portal-brand-text">
              <b>EinsteiniumLabs.io</b>
              <small>Learning Portal</small>
            </span>
          </a>
          <button
            type="button"
            className="portal-drawer-close"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
          >
            <IconClose size={16} />
          </button>
        </div>

        <div className="portal-sidebar-body">
          {sidebarContent ?? (
            <>
              <div className="portal-nav-group">
                <span className="portal-nav-label">Workspace</span>
                <nav>
                  <button
                    type="button"
                    className={activeView === 'dashboard' ? 'active' : ''}
                    onClick={() => navigateAndClose('dashboard')}
                  >
                    <IconOverview />
                    <span>Overview</span>
                  </button>
                  <button
                    type="button"
                    className={activeView === 'course' ? 'active' : ''}
                    onClick={() => navigateAndClose('course')}
                  >
                    <IconBook />
                    <span>My course</span>
                  </button>
                  <button
                    type="button"
                    className={
                      activeView === 'sql-practice' || activeView === 'python-practice'
                        ? 'active'
                        : ''
                    }
                    onClick={() => navigateAndClose('sql-practice')}
                  >
                    <IconTerminal />
                    <span>Practice lab</span>
                  </button>
                  <button
                    type="button"
                    className={activeView === 'submissions' ? 'active' : ''}
                    onClick={() => navigateAndClose('submissions')}
                  >
                    <IconUpload />
                    <span>Submissions</span>
                  </button>
                </nav>
              </div>

              {isAdmin && (
                <div className="portal-nav-group">
                  <span className="portal-nav-label">Administration</span>
                  <nav>
                    <button
                      type="button"
                      className={activeView === 'admin' ? 'active' : ''}
                      onClick={() => navigateAndClose('admin')}
                    >
                      <IconUsers />
                      <span>Admin requests</span>
                    </button>
                  </nav>
                </div>
              )}
            </>
          )}
        </div>

        <div className="portal-sidebar-footer">
          <div className="portal-account-card">
            <span className="portal-account-avatar">{getInitials(user)}</span>
            <div className="portal-account-info">
              <b>{displayName}</b>
              <small>{user.email}</small>
            </div>
            <button
              type="button"
              className="portal-account-logout"
              onClick={onSignOut}
              title="Sign out"
              aria-label="Sign out"
            >
              <IconLogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <main className="portal-main">
        <header className="portal-topbar">
          <div className="portal-topbar-left">
            <button
              type="button"
              className="portal-hamburger"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(true)}
            >
              <IconMenu size={18} />
            </button>
            {onToggleSidebar && (
              <button
                type="button"
                className="portal-sidebar-toggle"
                onClick={onToggleSidebar}
                aria-pressed={sidebarCollapsed}
                title={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar for wider workspace'}
              >
                <IconMenu size={15} />
                <span>{sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}</span>
              </button>
            )}
            <div className="portal-breadcrumb" aria-label="Breadcrumb">
              <button
                type="button"
                className="portal-crumb-root"
                onClick={() => onNavigate('dashboard')}
              >
                {meta.group}
              </button>
              <IconChevronRight size={13} className="portal-crumb-sep" />
              <span className="portal-crumb-current">{topbarTitle ?? meta.label}</span>
            </div>
          </div>

          <div className="portal-topbar-right">
            <span className={`portal-role-pill ${isAdmin ? 'is-admin' : 'is-student'}`}>
              <i aria-hidden="true" />
              {isAdmin ? 'Admin' : 'Learner'}
            </span>

            <div className="portal-user-menu-wrap" ref={menuRef}>
              <button
                type="button"
                className="portal-user-trigger"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((open) => !open)}
              >
                <span className="portal-user-avatar">{getInitials(user)}</span>
                <span className="portal-user-name">{displayName}</span>
                <IconChevronDown size={14} className="portal-user-chevron" />
              </button>

              {menuOpen && (
                <div className="portal-user-dropdown" role="menu">
                  <div className="portal-user-dropdown-head">
                    <b>{displayName}</b>
                    <small>{user.email}</small>
                    <span className={`portal-role-pill ${isAdmin ? 'is-admin' : 'is-student'}`}>
                      <i aria-hidden="true" />
                      {isAdmin ? 'Administrator' : 'Learner'}
                    </span>
                  </div>
                  <div className="portal-user-dropdown-sep" />
                  <button
                    type="button"
                    role="menuitem"
                    className="portal-user-dropdown-item is-danger"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                  >
                    <IconLogOut size={14} />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
