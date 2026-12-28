import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Database } from 'sql.js';
import {
  PRACTICE_DATABASES,
  SQL_CHALLENGES,
  SQL_GUIDE_ITEMS,
  type PracticeDbId,
  type SqlChallenge,
  type SqlGuideCategory,
  type SqlGuideItem,
} from '../data/sqlStudioData';
import {
  createDatabaseFromFile,
  createPracticeDatabase,
  inspectSchema,
  runSqlQuery,
  type SqlQueryResult,
  type TableSchema,
} from '../lib/sqlEngine';
import {
  IconChevronRight,
  IconClose,
  IconCopy,
  IconDatabase,
  IconDownload,
  IconMaximize,
  IconPlay,
  IconPlus,
  IconRotate,
  IconSearch,
  IconTable,
  IconUpload,
} from './PortalIcons';

type Worksheet = {
  id: string;
  name: string;
  sql: string;
  dirty: boolean;
};

type LogEntry = {
  id: string;
  time: string;
  level: 'ok' | 'err' | 'info';
  message: string;
};

type HistoryEntry = {
  id: string;
  sql: string;
  dbId: PracticeDbId;
  time: string;
  status: 'ok' | 'err';
  rows?: number;
  durationMs?: number;
  error?: string;
};

type ResultTab = 'results' | 'challenges' | 'guide' | 'logs' | 'stats' | 'history';
type DifficultyFilter = 'All' | 'Basics' | 'Intermediate' | 'Advanced';
type GuideFilter = 'All' | SqlGuideCategory;

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'ON',
  'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'AS', 'GROUP', 'BY', 'ORDER', 'ASC', 'DESC', 'HAVING',
  'LIMIT', 'OFFSET', 'DISTINCT', 'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'WITH',
  'OVER', 'PARTITION', 'BETWEEN', 'LIKE', 'EXISTS', 'CREATE', 'TABLE', 'INSERT', 'INTO', 'VALUES',
  'UPDATE', 'SET', 'DELETE', 'DROP', 'ALTER', 'ADD', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
  'PRAGMA', 'CAST', 'TRUE', 'FALSE', 'INTEGER', 'VARCHAR', 'DECIMAL', 'TEXT', 'DATE', 'REAL',
]);

const SQL_FUNCTIONS = new Set([
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'COALESCE', 'IFNULL', 'LENGTH', 'LOWER', 'UPPER',
  'SUBSTR', 'TRIM', 'DATE', 'STRFTIME', 'ROW_NUMBER', 'RANK', 'DENSE_RANK', 'LAG', 'LEAD',
  'FIRST_VALUE', 'LAST_VALUE', 'NTILE', 'ABS', 'NULLIF', 'TYPEOF', 'GROUP_CONCAT',
]);

function highlightSql(sql: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex =
    /(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(sql)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(sql.slice(lastIndex, match.index));
    }
    const text = match[0];
    if (text.startsWith('--') || text.startsWith('/*')) {
      tokens.push(
        <span key={key++} className="tok-cmt">
          {text}
        </span>,
      );
    } else if (text.startsWith("'")) {
      tokens.push(
        <span key={key++} className="tok-str">
          {text}
        </span>,
      );
    } else if (/^\d/.test(text)) {
      tokens.push(
        <span key={key++} className="tok-num">
          {text}
        </span>,
      );
    } else {
      const upper = text.toUpperCase();
      if (SQL_FUNCTIONS.has(upper)) {
        tokens.push(
          <span key={key++} className="tok-fn">
            {text}
          </span>,
        );
      } else if (SQL_KEYWORDS.has(upper)) {
        tokens.push(
          <span key={key++} className="tok-kw">
            {text}
          </span>,
        );
      } else {
        tokens.push(text);
      }
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < sql.length) {
    tokens.push(sql.slice(lastIndex));
  }
  return tokens;
}

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatCellValue(value: string | number | Uint8Array | null): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Uint8Array) return `<BLOB ${value.byteLength}B>`;
  return String(value);
}

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function formatSqlBasic(sql: string): string {
  const keywords = [
    'SELECT',
    'FROM',
    'WHERE',
    'LEFT JOIN',
    'RIGHT JOIN',
    'INNER JOIN',
    'FULL JOIN',
    'JOIN',
    'GROUP BY',
    'ORDER BY',
    'HAVING',
    'LIMIT',
    'UNION ALL',
    'UNION',
  ];
  let out = sql.trim().replace(/\s+/g, ' ');
  for (const kw of keywords) {
    const re = new RegExp(`\\s+\\b(${kw})\\b`, 'gi');
    out = out.replace(re, (_, matched: string) => `\n${matched.toUpperCase()}`);
  }
  return out;
}

type SqlPracticeProps = {
  onSubmitSql?: (file: File, notes: string) => void;
  initialSql?: { sql: string; fileName: string } | null;
  onConsumeInitialSql?: () => void;
};

let nextId = 2;

export function SqlPractice({
  onSubmitSql,
  initialSql = null,
  onConsumeInitialSql,
}: SqlPracticeProps) {
  const [dbId, setDbId] = useState<PracticeDbId>('retail');
  const [engineState, setEngineState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [engineError, setEngineError] = useState('');
  const [schema, setSchema] = useState<TableSchema[]>([]);
  const [openTables, setOpenTables] = useState<Set<string>>(new Set(['customers']));
  const [search, setSearch] = useState('');

  const [worksheets, setWorksheets] = useState<Worksheet[]>(() => [
    {
      id: 'ws-1',
      name: initialSql?.fileName ? initialSql.fileName.replace(/\.sql$/i, '') : 'Worksheet 1',
      sql: initialSql?.sql ?? PRACTICE_DATABASES.retail.defaultQuery,
      dirty: Boolean(initialSql?.sql),
    },
  ]);
  const [activeWsId, setActiveWsId] = useState('ws-1');

  const [resultTab, setResultTab] = useState<ResultTab>('results');
  const [result, setResult] = useState<SqlQueryResult | null>(null);
  const [queryError, setQueryError] = useState('');
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number } | null>(null);
  const [toast, setToast] = useState('');

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const [difficulty, setDifficulty] = useState<DifficultyFilter>('All');
  const [guideFilter, setGuideFilter] = useState<GuideFilter>('All');
  const [guideSearch, setGuideSearch] = useState('');
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [editorPct, setEditorPct] = useState(44);
  const [isResizing, setIsResizing] = useState(false);
  const [customDb, setCustomDb] = useState<{
    name: string;
    shortName: string;
    file: File;
  } | null>(null);

  const dbRef = useRef<Database | null>(null);
  const skipInitOnceRef = useRef(false);
  const dbUploadInputRef = useRef<HTMLInputElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeWs = worksheets.find((w) => w.id === activeWsId) ?? worksheets[0];
  const highlightedSql = useMemo(() => highlightSql(activeWs.sql), [activeWs.sql]);
  const lineCount = useMemo(() => Math.max(1, activeWs.sql.split('\n').length), [activeWs.sql]);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => {
    if (!initialSql) return;
    const baseName =
      initialSql.fileName.replace(/\.sql$/i, '').trim() || `Worksheet ${nextId}`;
    setWorksheets((current) => {
      const existing = current.find(
        (ws) => ws.name === baseName && ws.sql === initialSql.sql,
      );
      if (existing) {
        setActiveWsId(existing.id);
        return current;
      }
      if (
        current.length === 1 &&
        !current[0].dirty &&
        current[0].sql === PRACTICE_DATABASES.retail.defaultQuery
      ) {
        const updated = [{ ...current[0], name: baseName, sql: initialSql.sql, dirty: true }];
        setActiveWsId(current[0].id);
        return updated;
      }
      const id = `ws-${nextId++}`;
      setActiveWsId(id);
      return [...current, { id, name: baseName, sql: initialSql.sql, dirty: true }];
    });
    notify(`Opened "${initialSql.fileName}" in SQL Studio.`);
    onConsumeInitialSql?.();
  }, [initialSql, notify, onConsumeInitialSql]);

  const pushLog = useCallback((level: LogEntry['level'], message: string) => {
    setLogs((current) => [
      { id: `${Date.now()}-${Math.random()}`, time: nowTime(), level, message },
      ...current.slice(0, 49),
    ]);
  }, []);

  const executeQuery = useCallback(
    (sqlToRun: string, targetDbId: PracticeDbId = dbId) => {
      const db = dbRef.current;
      if (!db) return;

      setQueryError('');
      setSelectedCell(null);
      setResultTab('results');

      try {
        const res = runSqlQuery(db, sqlToRun);
        setResult(res);
        setSchema(inspectSchema(db));
        pushLog('ok', `Executed ${res.statementsCount} statement(s) · ${res.rows.length} rows in ${res.durationMs} ms`);
        setHistory((current) => [
          {
            id: `${Date.now()}-${Math.random()}`,
            sql: sqlToRun.trim(),
            dbId: targetDbId,
            time: nowTime(),
            status: 'ok',
            rows: res.rows.length,
            durationMs: res.durationMs,
          },
          ...current.slice(0, 29),
        ]);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Query failed.';
        setResult(null);
        setQueryError(message);
        pushLog('err', message);
        setHistory((current) => [
          {
            id: `${Date.now()}-${Math.random()}`,
            sql: sqlToRun.trim(),
            dbId: targetDbId,
            time: nowTime(),
            status: 'err',
            error: message,
          },
          ...current.slice(0, 29),
        ]);
      }
    },
    [dbId, pushLog],
  );

  // Initialize / switch / reset in-memory SQLite database.
  const [resetTick, setResetTick] = useState(0);
  const pendingQueryRef = useRef<string | null>(
    initialSql?.sql ?? PRACTICE_DATABASES.retail.defaultQuery,
  );

  useEffect(() => {
    if (skipInitOnceRef.current) {
      skipInitOnceRef.current = false;
      return;
    }
    let cancelled = false;

    const init = async () => {
      try {
        const nextDb = customDb
          ? (await createDatabaseFromFile(customDb.file)).db
          : await createPracticeDatabase(dbId);
        if (cancelled) {
          nextDb.close();
          return;
        }
        dbRef.current?.close();
        dbRef.current = nextDb;

        const tables = inspectSchema(nextDb);
        setSchema(tables);
        setOpenTables(new Set(tables[0]?.name ? [tables[0].name] : []));
        setEngineState('ready');
        setEngineError('');
        const activeLabel = customDb ? customDb.name : PRACTICE_DATABASES[dbId].name;
        pushLog('info', `Loaded ${activeLabel} (${tables.length} tables ready).`);

        const fallbackQuery = customDb
          ? tables[0]
            ? `SELECT *\nFROM "${tables[0].name.replaceAll('"', '""')}"\nLIMIT 50;`
            : "SELECT name, type FROM sqlite_master WHERE type = 'table';"
          : PRACTICE_DATABASES[dbId].defaultQuery;
        const sqlToRun = pendingQueryRef.current ?? fallbackQuery;
        pendingQueryRef.current = null;
        const initialRes = runSqlQuery(nextDb, sqlToRun);
        setResult(initialRes);
        setQueryError('');
        pushLog('ok', `Initial query returned ${initialRes.rows.length} rows in ${initialRes.durationMs} ms`);
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Failed to initialize SQL engine.';
        setEngineState('error');
        setEngineError(msg);
        pushLog('err', msg);
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [customDb, dbId, pushLog, resetTick]);

  useEffect(() => {
    return () => {
      dbRef.current?.close();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const updateActiveSql = (nextSql: string, dirty = true) => {
    setWorksheets((current) =>
      current.map((ws) => (ws.id === activeWs.id ? { ...ws, sql: nextSql, dirty } : ws)),
    );
  };

  const switchDatabase = (nextId: PracticeDbId, runSql?: string) => {
    const queryToUse = runSql ?? PRACTICE_DATABASES[nextId].defaultQuery;
    pendingQueryRef.current = queryToUse;
    setEngineState('loading');
    setCustomDb(null);
    setDbId(nextId);
    if (!runSql) {
      updateActiveSql(queryToUse, false);
    }
  };

  const handleUploadDatabase = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setEngineState('loading');
    setQueryError('');
    try {
      const loaded = await createDatabaseFromFile(file);
      const tables = inspectSchema(loaded.db);
      const starterSql = tables[0]
        ? `SELECT *\nFROM "${tables[0].name.replaceAll('"', '""')}"\nLIMIT 50;`
        : "SELECT name, type FROM sqlite_master WHERE type = 'table';";

      dbRef.current?.close();
      dbRef.current = loaded.db;
      skipInitOnceRef.current = true;
      setCustomDb({ name: loaded.name, shortName: loaded.shortName, file });
      setSchema(tables);
      setOpenTables(new Set(tables[0]?.name ? [tables[0].name] : []));
      setEngineState('ready');
      setEngineError('');
      updateActiveSql(starterSql, false);

      const initialRes = runSqlQuery(loaded.db, starterSql);
      setResult(initialRes);
      setResultTab('results');
      pushLog('info', `Uploaded database "${file.name}" (${tables.length} tables).`);
      notify(`Loaded "${file.name}" (${tables.length} table${tables.length === 1 ? '' : 's'}).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load database file.';
      setEngineState('ready');
      setQueryError(msg);
      pushLog('err', `Upload failed: ${msg}`);
      notify('Could not open database file.');
    }
  };

  const handleResetDb = () => {
    pendingQueryRef.current = activeWs.sql || PRACTICE_DATABASES[dbId].defaultQuery;
    setEngineState('loading');
    setResetTick((t) => t + 1);
    notify(customDb ? `Reloaded "${customDb.file.name}".` : 'Database reset to clean sample data.');
  };

  const addWorksheet = () => {
    const id = `ws-${nextId++}`;
    const name = `Worksheet ${worksheets.length + 1}`;
    const starter = `SELECT *\nFROM ${schema[0]?.name ?? 'customers'}\nLIMIT 10;`;
    setWorksheets((current) => [...current, { id, name, sql: starter, dirty: false }]);
    setActiveWsId(id);
  };

  const closeWorksheet = (id: string) => {
    if (worksheets.length <= 1) return;
    const idx = worksheets.findIndex((w) => w.id === id);
    const nextList = worksheets.filter((w) => w.id !== id);
    setWorksheets(nextList);
    if (activeWsId === id) {
      setActiveWsId(nextList[Math.max(0, idx - 1)].id);
    }
  };

  const toggleTable = (name: string) => {
    setOpenTables((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const insertAtCursor = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      updateActiveSql(`${activeWs.sql}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? activeWs.sql.length;
    const end = el.selectionEnd ?? activeWs.sql.length;
    const next = activeWs.sql.slice(0, start) + snippet + activeWs.sql.slice(end);
    updateActiveSql(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
    notify(`Inserted "${snippet}".`);
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(label);
    } catch {
      notify('Clipboard permission blocked.');
    }
  };

  const previewTable = (tableName: string) => {
    const sql = `SELECT *\nFROM ${tableName}\nLIMIT 50;`;
    updateActiveSql(sql, true);
    executeQuery(sql);
  };

  const loadChallenge = (ch: SqlChallenge) => {
    setActiveChallengeId(ch.id);
    updateActiveSql(ch.sql, false);
    setResultTab('results');
    if (ch.database !== dbId) {
      switchDatabase(ch.database, ch.sql);
    } else {
      executeQuery(ch.sql);
    }
    notify(`Loaded challenge: ${ch.title}`);
  };

  const loadGuideExample = (item: SqlGuideItem) => {
    setActiveChallengeId(null);
    updateActiveSql(item.exampleSql, true);
    setResultTab('results');
    if (item.database !== dbId) {
      switchDatabase(item.database, item.exampleSql);
    } else {
      executeQuery(item.exampleSql);
    }
    notify(`Loaded example: ${item.name}`);
  };

  const handleEditorScroll = () => {
    const el = textareaRef.current;
    if (!el) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = el.scrollTop;
      highlightRef.current.scrollLeft = el.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = el.scrollTop;
    }
  };

  const getRunnableSql = () => {
    const el = textareaRef.current;
    if (el && el.selectionStart !== el.selectionEnd) {
      const selected = activeWs.sql.slice(el.selectionStart, el.selectionEnd).trim();
      if (selected.length > 0) return selected;
    }
    return activeWs.sql;
  };

  const toggleLineComment = () => {
    const el = textareaRef.current;
    const text = activeWs.sql;
    const selStart = el ? el.selectionStart : 0;
    const selEnd = el ? el.selectionEnd : 0;

    // Expand selection to cover full lines.
    const blockStart = text.lastIndexOf('\n', Math.max(0, selStart - 1)) + 1;
    let blockEnd = text.indexOf('\n', selEnd);
    if (blockEnd === -1) blockEnd = text.length;
    // Avoid grabbing an extra empty line when selection ends right after a newline.
    if (selEnd > selStart && selEnd > blockStart && text[selEnd - 1] === '\n') {
      blockEnd = selEnd - 1;
    }

    const block = text.slice(blockStart, blockEnd);
    const lines = block.split('\n');
    const nonEmpty = lines.filter((line) => line.trim().length > 0);
    const allCommented =
      nonEmpty.length > 0 && nonEmpty.every((line) => /^\s*--/.test(line));

    const updatedLines = lines.map((line) => {
      if (line.trim().length === 0) return line;
      if (allCommented) {
        return line.replace(/^(\s*)--\s?/, '$1');
      }
      return `-- ${line}`;
    });

    const nextBlock = updatedLines.join('\n');
    const nextSql = text.slice(0, blockStart) + nextBlock + text.slice(blockEnd);
    updateActiveSql(nextSql, true);

    window.requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(blockStart, blockStart + nextBlock.length);
    });
  };

  const buildWorksheetFileName = () => {
    const base = (activeChallenge?.title || activeWs.name || 'query')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return `${base || 'query'}.sql`;
  };

  const handleDownloadSql = () => {
    const content = activeWs.sql.trim();
    if (!content) {
      notify('Nothing to download — editor is empty.');
      return;
    }
    const fileName = buildWorksheetFileName();
    const blob = new Blob([`${content}\n`], { type: 'text/sql;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded "${fileName}".`);
  };

  const handleSendToSubmissions = () => {
    const content = activeWs.sql.trim();
    if (!content) {
      notify('Write a SQL query before submitting.');
      return;
    }
    if (!onSubmitSql) return;
    const fileName = buildWorksheetFileName();
    const file = new File([`${content}\n`], fileName, { type: 'text/sql' });
    const activeDbLabel = customDb ? customDb.name : PRACTICE_DATABASES[dbId].name;
    const summaryNote = activeChallenge
      ? `Submitted from SQL Studio (${activeDbLabel} · Challenge: ${activeChallenge.title}).`
      : `Submitted from SQL Studio (${activeDbLabel}).`;
    onSubmitSql(file, summaryNote);
  };

  const handleEditorKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      executeQuery(getRunnableSql());
      return;
    }
    if (
      (event.ctrlKey || event.metaKey) &&
      (event.key === '/' || event.key === '?' || event.code === 'Slash')
    ) {
      event.preventDefault();
      toggleLineComment();
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const el = event.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = activeWs.sql.slice(0, start) + '  ' + activeWs.sql.slice(end);
      updateActiveSql(next);
      window.requestAnimationFrame(() => {
        el.setSelectionRange(start + 2, start + 2);
      });
    }
  };

  const handleTableKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!result || !result.rows.length || !selectedCell) return;
    const { row, col } = selectedCell;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedCell({ row: Math.min(result.rows.length - 1, row + 1), col });
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedCell({ row: Math.max(0, row - 1), col });
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSelectedCell({ row, col: Math.min(result.columns.length - 1, col + 1) });
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSelectedCell({ row, col: Math.max(0, col - 1) });
    }
  };

  const handleCopyCell = () => {
    if (!result || !selectedCell) return;
    const value = formatCellValue(result.rows[selectedCell.row]?.[selectedCell.col] ?? null);
    void copyText(value, 'Cell copied.');
  };

  const handleCopyResults = () => {
    if (!result) return;
    const header = result.columns.join('\t');
    const body = result.rows.map((r) => r.map(formatCellValue).join('\t')).join('\n');
    void copyText(`${header}\n${body}`, 'Displayed results copied (TSV).');
  };

  const handleDownloadCsv = () => {
    if (!result) return;
    const lines = [
      result.columns.map(csvEscape).join(','),
      ...result.rows.map((r) => r.map((v) => csvEscape(formatCellValue(v))).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${customDb ? customDb.shortName : PRACTICE_DATABASES[dbId].shortName}-results.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify('CSV exported.');
  };

  const handleExportJson = () => {
    if (!result) return;
    const records = result.rows.map((row) =>
      Object.fromEntries(result.columns.map((col, idx) => [col, row[idx] ?? null])),
    );
    const blob = new Blob([JSON.stringify(records, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${customDb ? customDb.shortName : PRACTICE_DATABASES[dbId].shortName}-results.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify('JSON exported.');
  };

  const handleSplitPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const container = workspaceRef.current;
    if (!container) return;

    event.preventDefault();
    setIsResizing(true);

    const updateSplit = (clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.height <= 0) return;
      const pct = ((clientY - rect.top) / rect.height) * 100;
      setEditorPct(Math.min(76, Math.max(22, pct)));
    };

    const onPointerMove = (moveEvent: PointerEvent) => {
      updateSplit(moveEvent.clientY);
    };

    const onPointerUp = () => {
      setIsResizing(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const filteredSchema = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return schema;
    return schema.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.columns.some((c) => c.name.toLowerCase().includes(q)),
    );
  }, [schema, search]);

  const filteredChallenges = useMemo(
    () =>
      difficulty === 'All'
        ? SQL_CHALLENGES
        : SQL_CHALLENGES.filter((ch) => ch.difficulty === difficulty),
    [difficulty],
  );

  const filteredGuide = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    return SQL_GUIDE_ITEMS.filter((item) => {
      if (guideFilter !== 'All' && item.category !== guideFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.syntax.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [guideFilter, guideSearch]);

  const handleExportSqlGuide = () => {
    const lines = [
      '# SQL Built-in Functions & Clauses Reference',
      '',
      ...filteredGuide.map(
        (item) => `- **\`${item.name}\`** (\`${item.category}\`) — \`${item.syntax}\`: ${item.description}`,
      ),
    ];
    const blob = new Blob([`${lines.join('\n')}\n`], {
      type: 'text/markdown;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sql-functions-guide.md';
    link.click();
    URL.revokeObjectURL(url);
    notify('Exported SQL reference (.md).');
  };

  const activeChallenge = SQL_CHALLENGES.find((c) => c.id === activeChallengeId) ?? null;

  return (
    <div className={`sql-studio-wrap ${isFullscreen ? 'is-fullscreen' : ''}`}>
      <div className={`sql-studio ${isDark ? 'is-dark' : ''}`}>
        {/* Top Toolbar */}
        <header className="ss-topbar">
          <div className="ss-brand">
            <IconDatabase size={16} />
            <strong>SQL Studio</strong>
            <span className="ss-engine-pill">
              <i
                className={`ss-engine-dot ${
                  engineState === 'loading'
                    ? 'is-loading'
                    : engineState === 'error'
                      ? 'is-error'
                      : ''
                }`}
              />
              SQLite · {engineState}
            </span>
          </div>

          <div className="ss-topbar-actions">
            <button
              type="button"
              className={`ss-tool-btn ${resultTab === 'challenges' ? 'is-active' : ''}`}
              onClick={() =>
                setResultTab((tab) => (tab === 'challenges' ? 'results' : 'challenges'))
              }
            >
              SQL Challenges
            </button>

            <button
              type="button"
              className={`ss-tool-btn ${resultTab === 'guide' ? 'is-active' : ''}`}
              onClick={() => setResultTab((tab) => (tab === 'guide' ? 'results' : 'guide'))}
            >
              SQL Guide
            </button>

            <select
              className="ss-db-select"
              aria-label="Active practice database"
              value={customDb ? 'custom' : dbId}
              onChange={(e) => {
                if (e.target.value !== 'custom') {
                  switchDatabase(e.target.value as PracticeDbId);
                }
              }}
            >
              {(Object.keys(PRACTICE_DATABASES) as PracticeDbId[]).map((key) => (
                <option key={key} value={key}>
                  {PRACTICE_DATABASES[key].name}
                </option>
              ))}
              {customDb && <option value="custom">Uploaded: {customDb.name}</option>}
            </select>

            <input
              ref={dbUploadInputRef}
              type="file"
              accept=".db,.sqlite,.sqlite3,.sql,.csv"
              hidden
              onChange={handleUploadDatabase}
            />
            <button
              type="button"
              className="ss-tool-btn"
              onClick={() => dbUploadInputRef.current?.click()}
              title="Upload a .db, .sqlite, .sql, or .csv database file"
            >
              <IconUpload size={13} />
              Upload DB
            </button>

            <button
              type="button"
              className="ss-tool-btn"
              onClick={handleResetDb}
              title="Reset database to initial sample rows"
            >
              <IconRotate size={13} />
              Reset DB
            </button>

            <button
              type="button"
              className="ss-tool-btn"
              onClick={() => setIsDark((d) => !d)}
              title="Toggle editor theme"
            >
              {isDark ? 'Light' : 'Dark'}
            </button>

            <button
              type="button"
              className="ss-tool-btn ss-icon-only"
              onClick={() => setIsFullscreen((f) => !f)}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen studio'}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen studio'}
            >
              <IconMaximize size={14} />
            </button>
          </div>
        </header>

        {/* Main Studio Body */}
        <div className="ss-body">
          {/* Left Database Explorer */}
          <aside className="ss-explorer" aria-label="Database explorer">
            <div className="ss-explorer-head">
              <div className="ss-explorer-title">
                <span>Database explorer</span>
                <span className="ss-table-count">{schema.length} tables</span>
              </div>
              <small>Open a table to inspect columns or preview its rows.</small>
              <div className="ss-search-wrap">
                <IconSearch size={13} />
                <input
                  type="text"
                  className="ss-search-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search objects..."
                />
              </div>
            </div>

            <div className="ss-tree">
              <div className="ss-tree-db">
                <IconDatabase size={13} />
                <span>{customDb ? customDb.shortName : PRACTICE_DATABASES[dbId].shortName}</span>
              </div>
              <div className="ss-tree-schema">
                <span>main</span>
              </div>

              {filteredSchema.map((tbl) => {
                const isOpen = openTables.has(tbl.name) || Boolean(search.trim());
                return (
                  <div className="ss-table-group" key={tbl.name}>
                    <button
                      type="button"
                      className={`ss-table-btn ${isOpen ? 'is-open' : ''}`}
                      onClick={() => toggleTable(tbl.name)}
                      aria-expanded={isOpen}
                    >
                      <span className="ss-table-chevron">
                        <IconChevronRight size={12} />
                      </span>
                      <IconTable size={13} />
                      <span className="ss-table-name">{tbl.name}</span>
                      <span className="ss-table-count">{tbl.rowCount}</span>
                    </button>

                    {isOpen && (
                      <div className="ss-table-detail">
                        <div className="ss-table-actions">
                          <button
                            type="button"
                            className="ss-mini-btn"
                            onClick={() => previewTable(tbl.name)}
                          >
                            Preview data
                          </button>
                          <button
                            type="button"
                            className="ss-mini-btn"
                            onClick={() => void copyText(tbl.name, `Copied "${tbl.name}".`)}
                          >
                            Copy name
                          </button>
                          <button
                            type="button"
                            className="ss-mini-btn"
                            onClick={() => insertAtCursor(tbl.name)}
                          >
                            Insert
                          </button>
                        </div>

                        <div className="ss-col-list">
                          {tbl.columns.map((col) => (
                            <div className="ss-col-row" key={col.name}>
                              <span
                                className="ss-col-name"
                                title={`${col.name} (${col.type})`}
                                onClick={() => void copyText(col.name, `Column "${col.name}" copied.`)}
                              >
                                {col.name}
                                {col.pk && <em>PK</em>}
                              </span>
                              <span className="ss-col-type">{col.type}</span>
                              <button
                                type="button"
                                className="ss-col-insert"
                                title={`Insert ${col.name}`}
                                aria-label={`Insert ${col.name}`}
                                onClick={() => insertAtCursor(col.name)}
                              >
                                +
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredSchema.length === 0 && (
                <div className="ss-empty-result">No matching tables or columns.</div>
              )}
            </div>

            <div className="ss-explorer-footer">
              <button
                type="button"
                className={`ss-tool-btn ${resultTab === 'challenges' ? 'is-active' : ''}`}
                onClick={() => setResultTab('challenges')}
              >
                Guided SQL Examples
              </button>
              <span className="ss-explorer-hint">
                In-browser SQLite WASM sandbox. Reset DB restores initial rows; worksheets stay intact.
              </span>
            </div>
          </aside>

          {/* Right Split: Editor + Results */}
          <div
            className="ss-workspace"
            ref={workspaceRef}
            style={{ '--ss-editor-pct': `${editorPct}%` } as React.CSSProperties}
          >
            <section className="ss-editor-pane">
              <div className="ss-tabs" role="tablist" aria-label="SQL worksheets">
                {worksheets.map((ws) => (
                  <div
                    key={ws.id}
                    className={`ss-tab ${ws.id === activeWs.id ? 'active' : ''}`}
                    role="tab"
                    aria-selected={ws.id === activeWs.id}
                    onClick={() => setActiveWsId(ws.id)}
                  >
                    <span>
                      {ws.name}
                      {ws.dirty ? ' •' : ''}
                    </span>
                    {worksheets.length > 1 && (
                      <button
                        type="button"
                        className="ss-tab-close"
                        aria-label={`Close ${ws.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          closeWorksheet(ws.id);
                        }}
                      >
                        <IconClose size={11} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="ss-tab-add"
                  title="New worksheet"
                  aria-label="New worksheet"
                  onClick={addWorksheet}
                >
                  <IconPlus size={14} />
                </button>
              </div>

              <div className="ss-editor-toolbar">
                <div className="ss-editor-toolbar-left">
                  <button
                    type="button"
                    className="ss-run-btn"
                    disabled={engineState !== 'ready'}
                    onClick={() => executeQuery(getRunnableSql())}
                    title="Run selected query or entire worksheet (Ctrl/⌘ + Enter)"
                  >
                    <IconPlay size={12} />
                    Run SQL
                  </button>
                  <button
                    type="button"
                    className="ss-tool-btn"
                    onClick={toggleLineComment}
                    title="Toggle SQL line comment (Ctrl/⌘ + /)"
                  >
                    -- Comment
                  </button>
                  <button
                    type="button"
                    className="ss-tool-btn"
                    onClick={() => updateActiveSql(formatSqlBasic(activeWs.sql))}
                  >
                    Format
                  </button>
                  <button
                    type="button"
                    className="ss-tool-btn"
                    onClick={() =>
                      updateActiveSql(
                        activeChallenge && activeChallenge.database === dbId
                          ? activeChallenge.sql
                          : PRACTICE_DATABASES[dbId].defaultQuery,
                        false,
                      )
                    }
                  >
                    Reset query
                  </button>
                  <button
                    type="button"
                    className="ss-tool-btn"
                    onClick={handleDownloadSql}
                    title="Download worksheet as a .sql file"
                  >
                    <IconDownload size={12} />
                    .sql
                  </button>
                  {onSubmitSql && (
                    <button
                      type="button"
                      className="ss-tool-btn is-active"
                      onClick={handleSendToSubmissions}
                      title="Attach this .sql file on the Submissions page"
                    >
                      <IconUpload size={12} />
                      Submit SQL
                    </button>
                  )}
                </div>
                <span className="ss-shortcut-hint">
                  {activeChallenge ? `${activeChallenge.title} · ` : ''}Ctrl+/ · Ctrl+Enter
                </span>
              </div>

              <div className="ss-code-shell">
                <div className="ss-gutter" ref={gutterRef} aria-hidden="true">
                  {Array.from({ length: lineCount }, (_, idx) => (
                    <div key={idx}>{idx + 1}</div>
                  ))}
                </div>
                <div className="ss-code-stage">
                  <pre className="ss-code-highlight" ref={highlightRef} aria-hidden="true">
                    {highlightedSql}
                    {'\n'}
                  </pre>
                  <textarea
                    ref={textareaRef}
                    className="ss-code-input"
                    value={activeWs.sql}
                    onChange={(e) => updateActiveSql(e.target.value)}
                    onScroll={handleEditorScroll}
                    onKeyDown={handleEditorKeyDown}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    data-gramm="false"
                    data-gramm_editor="false"
                    data-enable-grammarly="false"
                    aria-label="SQL query editor"
                  />
                </div>
              </div>
            </section>

            <div
              className={`ss-split-handle ${isResizing ? 'is-dragging' : ''}`}
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize SQL editor and results pane"
              aria-valuemin={22}
              aria-valuemax={76}
              aria-valuenow={Math.round(editorPct)}
              tabIndex={0}
              title="Drag to resize editor & terminal · Double-click to reset"
              onPointerDown={handleSplitPointerDown}
              onDoubleClick={() => setEditorPct(44)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setEditorPct((p) => Math.max(22, p - 4));
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setEditorPct((p) => Math.min(76, p + 4));
                } else if (e.key === 'Home') {
                  e.preventDefault();
                  setEditorPct(44);
                }
              }}
            />

            {/* Results Workbench */}
            <section className="ss-results-pane">
              <div className="ss-results-tabs" role="tablist" aria-label="Query output tabs">
                {(
                  [
                    ['results', 'Results'],
                    ['challenges', `Challenges (${SQL_CHALLENGES.length})`],
                    ['guide', `SQL Guide (${SQL_GUIDE_ITEMS.length})`],
                    ['logs', `Execution logs (${logs.length})`],
                    ['stats', 'Query statistics'],
                    ['history', `Query history (${history.length})`],
                  ] as Array<[ResultTab, string]>
                ).map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    role="tab"
                    aria-selected={resultTab === key}
                    className={`ss-res-tab ${resultTab === key ? 'active' : ''}`}
                    onClick={() => setResultTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {resultTab === 'results' && (
                <>
                  <div className="ss-status-bar">
                    <div className="ss-status-meta">
                      {engineError ? (
                        <span className="ss-status-err">Engine error: {engineError}</span>
                      ) : queryError ? (
                        <span className="ss-status-err">● Query error</span>
                      ) : result ? (
                        <>
                          <i className="ss-engine-dot" />
                          <span>
                            Executed · {result.rows.length} row{result.rows.length === 1 ? '' : 's'} ·{' '}
                            {result.durationMs} ms
                          </span>
                        </>
                      ) : (
                        <span>Ready — press Run SQL or Ctrl+Enter</span>
                      )}
                      {toast && <span className="ss-status-toast">· {toast}</span>}
                    </div>

                    <div className="ss-result-actions">
                      <button
                        type="button"
                        className="ss-tool-btn"
                        disabled={!selectedCell || !result}
                        onClick={handleCopyCell}
                      >
                        <IconCopy size={12} />
                        Copy cell
                      </button>
                      <button
                        type="button"
                        className="ss-tool-btn"
                        disabled={!result || result.rows.length === 0}
                        onClick={handleCopyResults}
                      >
                        <IconCopy size={12} />
                        Copy results
                      </button>
                      <button
                        type="button"
                        className="ss-tool-btn"
                        disabled={!result || result.rows.length === 0}
                        onClick={handleDownloadCsv}
                      >
                        <IconDownload size={12} />
                        Export CSV
                      </button>
                      <button
                        type="button"
                        className="ss-tool-btn"
                        disabled={!result || result.rows.length === 0}
                        onClick={handleExportJson}
                      >
                        <IconDownload size={12} />
                        Export JSON
                      </button>
                    </div>
                  </div>

                  <div
                    className="ss-grid-wrap"
                    tabIndex={0}
                    onKeyDown={handleTableKeyDown}
                    aria-label="Query results table"
                  >
                    {queryError ? (
                      <div className="ss-error-box" role="alert">
                        <strong>SQL execution error</strong>
                        {queryError}
                      </div>
                    ) : !result ? (
                      <div className="ss-empty-result">
                        Run a query to inspect results here.
                      </div>
                    ) : result.columns.length === 0 ? (
                      <div className="ss-empty-result">Statement completed with no rows returned.</div>
                    ) : (
                      <table className="ss-table">
                        <thead>
                          <tr>
                            <th className="ss-rownum-head">#</th>
                            {result.columns.map((col, idx) => {
                              const isNum =
                                result.columnTypes[idx] === 'INTEGER' ||
                                result.columnTypes[idx] === 'DECIMAL';
                              return (
                                <th key={`${col}-${idx}`} className={isNum ? 'is-num' : ''}>
                                  {col}
                                  <span className="ss-th-type">{result.columnTypes[idx]}</span>
                                </th>
                              );
                            })}
                            <th className="ss-filler-col" aria-hidden="true" />
                          </tr>
                        </thead>
                        <tbody>
                          {result.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              <td className="ss-rownum">{rIdx + 1}</td>
                              {row.map((cell, cIdx) => {
                                const isSelected =
                                  selectedCell?.row === rIdx && selectedCell?.col === cIdx;
                                const isNull = cell === null || cell === undefined;
                                const isNum = typeof cell === 'number';
                                return (
                                  <td
                                    key={cIdx}
                                    className={`${isNum ? 'is-num' : ''} ${
                                      isSelected ? 'is-selected' : ''
                                    }`}
                                    title={isNull ? 'NULL' : formatCellValue(cell)}
                                    onClick={() => setSelectedCell({ row: rIdx, col: cIdx })}
                                  >
                                    {isNull ? (
                                      <span className="ss-null">NULL</span>
                                    ) : (
                                      formatCellValue(cell)
                                    )}
                                  </td>
                                );
                              })}
                              <td className="ss-filler-col" aria-hidden="true" />
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </>
              )}

              {resultTab === 'challenges' && (
                <div className="ss-grid-wrap">
                  <div className="ss-ch-tab-panel">
                    <div className="ss-ch-tab-head">
                      <div className="ss-ch-filters">
                        {(['All', 'Basics', 'Intermediate', 'Advanced'] as DifficultyFilter[]).map(
                          (level) => (
                            <button
                              type="button"
                              key={level}
                              className={`ss-tool-btn ${difficulty === level ? 'is-active' : ''}`}
                              onClick={() => setDifficulty(level)}
                            >
                              {level}
                            </button>
                          ),
                        )}
                      </div>
                      <span className="ss-shortcut-hint">
                        Click any challenge to load its database, query, and run it
                      </span>
                    </div>

                    <div className="ss-ch-grid">
                      {filteredChallenges.map((ch) => (
                        <button
                          type="button"
                          key={ch.id}
                          className={`ss-ch-card ${ch.id === activeChallengeId ? 'active' : ''}`}
                          onClick={() => loadChallenge(ch)}
                        >
                          <div className="ss-ch-top">
                            <span className={`ss-ch-diff ${ch.difficulty.toLowerCase()}`}>
                              {ch.difficulty}
                            </span>
                            <span className="ss-ch-db">{PRACTICE_DATABASES[ch.database].name}</span>
                          </div>
                          <strong>{ch.title}</strong>
                          <small>{ch.objective}</small>
                          <span className="ss-ch-hint">Hint: {ch.hint}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {resultTab === 'guide' && (
                <div className="ss-grid-wrap">
                  <div className="ss-ch-tab-panel">
                    <div className="ss-ch-tab-head">
                      <div className="ss-ch-filters">
                        {(
                          [
                            'All',
                            'Aggregates',
                            'Filtering',
                            'Joins & Grouping',
                            'Window Functions',
                            'CTEs & Strings',
                          ] as GuideFilter[]
                        ).map((cat) => (
                          <button
                            type="button"
                            key={cat}
                            className={`ss-tool-btn ${guideFilter === cat ? 'is-active' : ''}`}
                            onClick={() => setGuideFilter(cat)}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                      <div className="py-guide-right">
                        <div className="ss-guide-search">
                          <IconSearch size={12} />
                          <input
                            type="text"
                            value={guideSearch}
                            onChange={(e) => setGuideSearch(e.target.value)}
                            placeholder="Find COUNT, DISTINCT, MIN..."
                          />
                        </div>
                        <button
                          type="button"
                          className="ss-tool-btn"
                          onClick={handleExportSqlGuide}
                          title="Export this SQL functions reference as Markdown"
                        >
                          <IconDownload size={12} />
                          Export .md
                        </button>
                      </div>
                    </div>

                    <div className="py-ref-grid">
                      {filteredGuide.map((item) => (
                        <div className="py-ref-chip" key={item.id} title={item.description}>
                          <div className="py-ref-main">
                            <code className="py-ref-name">{item.name}</code>
                            <span className="py-ref-syntax">{item.syntax}</span>
                          </div>
                          <div className="py-ref-actions">
                            <button
                              type="button"
                              className="ss-mini-btn"
                              onClick={() => insertAtCursor(item.name.replace(/\(\)$/, '('))}
                              title={`Insert ${item.name}`}
                            >
                              Insert
                            </button>
                            <button
                              type="button"
                              className="ss-mini-btn is-run"
                              onClick={() => loadGuideExample(item)}
                              title={item.description}
                            >
                              Run ↗
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {filteredGuide.length === 0 && (
                      <div className="ss-empty-result">No matching SQL functions found.</div>
                    )}
                  </div>
                </div>
              )}

              {resultTab === 'logs' && (
                <div className="ss-grid-wrap">
                  <div className="ss-log-list">
                    {logs.length === 0 ? (
                      <div className="ss-empty-result">No execution logs yet.</div>
                    ) : (
                      logs.map((entry) => (
                        <div className="ss-log-row" key={entry.id}>
                          <span className="ss-log-time">{entry.time}</span>
                          <span className={`ss-log-level ${entry.level}`}>{entry.level}</span>
                          <span className="ss-log-msg">{entry.message}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {resultTab === 'stats' && (
                <div className="ss-grid-wrap">
                  <div className="ss-stats-grid">
                    <div className="ss-stat-card">
                      <small>Execution time</small>
                      <strong>{result ? `${result.durationMs} ms` : '—'}</strong>
                    </div>
                    <div className="ss-stat-card">
                      <small>Rows returned</small>
                      <strong>{result ? result.rows.length : '—'}</strong>
                    </div>
                    <div className="ss-stat-card">
                      <small>Columns</small>
                      <strong>{result ? result.columns.length : '—'}</strong>
                    </div>
                    <div className="ss-stat-card">
                      <small>Statements</small>
                      <strong>{result ? result.statementsCount : '—'}</strong>
                    </div>
                    <div className="ss-stat-card">
                      <small>Database</small>
                      <strong className="is-text" title={PRACTICE_DATABASES[dbId].shortName}>
                        {PRACTICE_DATABASES[dbId].shortName}
                      </strong>
                    </div>
                    <div className="ss-stat-card">
                      <small>Schema tables</small>
                      <strong>{schema.length}</strong>
                    </div>
                  </div>
                </div>
              )}

              {resultTab === 'history' && (
                <div className="ss-grid-wrap">
                  <div className="ss-history-list">
                    {history.length === 0 ? (
                      <div className="ss-empty-result">Run a query to populate history.</div>
                    ) : (
                      history.map((item) => (
                        <div className="ss-history-row" key={item.id}>
                          <div className="ss-history-main">
                            <div className="ss-history-sql">{item.sql}</div>
                            <div className="ss-history-meta">
                              {item.time} · {PRACTICE_DATABASES[item.dbId].name} ·{' '}
                              {item.status === 'ok'
                                ? `${item.rows} rows · ${item.durationMs} ms`
                                : `Error: ${item.error}`}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="ss-tool-btn"
                            onClick={() => {
                              updateActiveSql(item.sql, true);
                              if (item.dbId !== dbId) {
                                switchDatabase(item.dbId, item.sql);
                              } else {
                                executeQuery(item.sql);
                              }
                            }}
                          >
                            Load &amp; run
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
