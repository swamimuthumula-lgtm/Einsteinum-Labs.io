import { useEffect, useState } from 'react';
import { IconDatabase, IconTerminal } from './PortalIcons';
import { PythonPractice } from './PythonPractice';
import { SqlPractice } from './SqlPractice';

export type PracticeMode = 'sql' | 'python';

export type PracticeDataFile = {
  title: string;
  url: string;
  type?: string;
};

type PracticeStudioProps = {
  mode: PracticeMode;
  onModeChange: (mode: PracticeMode) => void;
  onSubmitFile?: (file: File, notes: string) => void;
  initialSql?: { sql: string; fileName: string } | null;
  onConsumeInitialSql?: () => void;
  initialCode?: { code: string; fileName: string; isNotebook?: boolean } | null;
  onConsumeInitialCode?: () => void;
  dataFiles?: PracticeDataFile[];
  embedded?: boolean;
};

export function PracticeStudio({
  mode,
  onModeChange,
  onSubmitFile,
  initialSql = null,
  onConsumeInitialSql,
  initialCode = null,
  onConsumeInitialCode,
  dataFiles = [],
  embedded = false,
}: PracticeStudioProps) {
  const [pythonEverOpened, setPythonEverOpened] = useState(mode === 'python');

  useEffect(() => {
    if (mode === 'python') {
      setPythonEverOpened(true);
    }
  }, [mode]);

  const selectMode = (next: PracticeMode) => {
    if (next === 'python' && !pythonEverOpened) {
      setPythonEverOpened(true);
    }
    onModeChange(next);
  };

  const showPython = mode === 'python' || pythonEverOpened;

  return (
    <div className={`practice-hub${embedded ? ' is-embedded' : ''}`}>
      <div className="practice-hub-bar">
        <div className="practice-hub-copy">
          <span className="practice-hub-kicker">Interactive Practice Lab</span>
          <span className="practice-hub-sub">
            Switch seamlessly between SQLite SQL queries and Python 3.12 data scripts.
          </span>
        </div>

        <div className="practice-switcher" role="tablist" aria-label="Practice language">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'sql'}
            className={`practice-switch-btn ${mode === 'sql' ? 'is-active' : ''}`}
            onClick={() => selectMode('sql')}
          >
            <IconDatabase size={14} />
            <span>SQL Studio</span>
            <span className="practice-switch-badge">SQLite</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'python'}
            className={`practice-switch-btn ${mode === 'python' ? 'is-active' : ''}`}
            onClick={() => selectMode('python')}
          >
            <IconTerminal size={14} />
            <span>Python Studio</span>
            <span className="practice-switch-badge">3.12</span>
          </button>
        </div>
      </div>

      <div style={{ display: mode === 'sql' ? 'block' : 'none' }}>
        <SqlPractice
          onSubmitSql={onSubmitFile}
          initialSql={initialSql}
          onConsumeInitialSql={onConsumeInitialSql}
        />
      </div>

      {showPython && (
        <div style={{ display: mode === 'python' ? 'block' : 'none' }}>
          <PythonPractice
            onSubmitPython={onSubmitFile}
            initialCode={initialCode}
            onConsumeInitialCode={onConsumeInitialCode}
            dataFiles={dataFiles}
          />
        </div>
      )}
    </div>
  );
}
