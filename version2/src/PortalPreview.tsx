import { useCallback, useState, type ReactNode } from 'react';
import { DatabaseCourseView } from './components/DatabaseCourseView';
import { AdminRequests } from './components/AdminRequests';
import { DatabaseDashboard } from './components/DatabaseDashboard';
import { PracticeStudio, type PracticeMode } from './components/PracticeStudio';
import { SubmissionsView } from './components/SubmissionsView';
import { PortalShell, type PortalView } from './components/PortalShell';
import type { CustomUser } from './lib/customAuth';

type PortalPreviewProps = {
  user: CustomUser;
  activeView: PortalView;
  onNavigate: (view: PortalView) => void;
  onSignOut: () => void;
  onAuthExpired: () => void;
};

export function PortalPreview({
  user,
  activeView,
  onNavigate,
  onSignOut,
  onAuthExpired,
}: PortalPreviewProps) {
  const [courseSidebar, setCourseSidebar] = useState<ReactNode>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<{ file: File; notes: string } | null>(null);
  const [pendingSql, setPendingSql] = useState<{ sql: string; fileName: string } | null>(null);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('sql');
  const safeView: PortalView =
    activeView === 'admin' && user.role !== 'admin' ? 'dashboard' : activeView;

  const handleNavigate = (next: PortalView) => {
    if (next !== 'course') setCourseSidebar(null);
    if (next === 'python-practice') setPracticeMode('python');
    else if (next === 'sql-practice') setPracticeMode('sql');
    onNavigate(next);
  };

  const handleSubmitFromSql = useCallback(
    (file: File, notes: string) => {
      setPendingDraft({ file, notes });
      setCourseSidebar(null);
      onNavigate('submissions');
    },
    [onNavigate],
  );

  const handleOpenInSqlStudio = useCallback(
    (sql: string, fileName: string) => {
      setPendingSql({ sql, fileName });
      setPracticeMode('sql');
      setCourseSidebar(null);
      onNavigate('sql-practice');
    },
    [onNavigate],
  );

  const clearPendingDraft = useCallback(() => {
    setPendingDraft(null);
  }, []);

  const clearPendingSql = useCallback(() => {
    setPendingSql(null);
  }, []);

  return (
    <PortalShell
      user={user}
      activeView={safeView}
      onNavigate={handleNavigate}
      onSignOut={onSignOut}
      sidebarContent={safeView === 'course' ? courseSidebar : null}
      sidebarCollapsed={sidebarCollapsed}
      onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
    >
      {safeView === 'admin' ? (
        <AdminRequests onAuthExpired={onAuthExpired} />
      ) : safeView === 'course' ? (
        <DatabaseCourseView
          user={user}
          onAuthExpired={onAuthExpired}
          onSidebarChange={setCourseSidebar}
          focusMode={sidebarCollapsed}
          onToggleFocusMode={() => setSidebarCollapsed((c) => !c)}
        />
      ) : safeView === 'submissions' ? (
        <SubmissionsView
          user={user}
          onAuthExpired={onAuthExpired}
          initialFile={pendingDraft?.file ?? null}
          initialNotes={pendingDraft?.notes ?? ''}
          onConsumeInitial={clearPendingDraft}
          onOpenInSqlStudio={handleOpenInSqlStudio}
        />
      ) : safeView === 'sql-practice' || safeView === 'python-practice' ? (
        <PracticeStudio
          mode={safeView === 'python-practice' ? 'python' : practiceMode}
          onModeChange={(nextMode) => {
            setPracticeMode(nextMode);
            if (safeView === 'python-practice' && nextMode === 'sql') {
              onNavigate('sql-practice');
            }
          }}
          onSubmitFile={handleSubmitFromSql}
          initialSql={pendingSql}
          onConsumeInitialSql={clearPendingSql}
        />
      ) : (
        <DatabaseDashboard user={user} onNavigate={handleNavigate} onAuthExpired={onAuthExpired} />
      )}
    </PortalShell>
  );
}
