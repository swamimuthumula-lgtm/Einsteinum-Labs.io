import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  PYTHON_CHALLENGES,
  PYTHON_DEFAULT_CODE,
  PYTHON_GUIDE_ITEMS,
  type PythonChallenge,
  type PythonGuideCategory,
  type PythonGuideItem,
} from '../data/pythonStudioData';
import {
  getPyodideRuntime,
  mountFileInPyodide,
  runPythonCode,
  type PyodideInterface,
  type PythonRunResult,
} from '../lib/pythonEngine';
import {
  extractOriginalFileName,
  parseIpynbCells,
  serializeNotebookCells,
  type NotebookCellItem,
} from '../lib/notebook';
import { NotebookView } from './NotebookView';
import {
  IconClose,
  IconCopy,
  IconDownload,
  IconMaximize,
  IconPlay,
  IconPlus,
  IconSearch,
  IconTerminal,
  IconUpload,
} from './PortalIcons';

type PyWorksheet = {
  id: string;
  name: string;
  code: string;
  dirty: boolean;
  kind?: 'script' | 'notebook';
  cells?: NotebookCellItem[];
};

type LogEntry = {
  id: string;
  time: string;
  level: 'ok' | 'err' | 'info';
  message: string;
};

type HistoryEntry = {
  id: string;
  code: string;
  time: string;
  status: 'ok' | 'err';
  durationMs?: number;
  error?: string;
};

type OutputTab = 'output' | 'challenges' | 'guide' | 'logs' | 'history';
type DifficultyFilter = 'All' | 'Basics' | 'Intermediate' | 'Advanced';
type GuideFilter = 'All' | PythonGuideCategory;

const GUIDE_CATEGORIES: GuideFilter[] = [
  'All',
  'Built-ins',
  'Strings',
  'Lists & Dicts',
  'Collections',
  'Math & Stats',
  'JSON & Regex',
];

const PY_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class',
  'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return',
  'try', 'while', 'with', 'yield',
]);

const PY_BUILTINS = new Set([
  'print', 'len', 'range', 'sum', 'min', 'max', 'sorted', 'enumerate', 'zip', 'map', 'filter',
  'list', 'dict', 'set', 'tuple', 'int', 'float', 'str', 'bool', 'round', 'abs', 'any', 'all',
  'isinstance', 'type', 'repr', 'Counter', 'defaultdict', 'dataclass',
]);

function highlightPython(code: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex =
    /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(code.slice(lastIndex, match.index));
    }
    const text = match[0];
    if (text.startsWith('#')) {
      tokens.push(
        <span key={key++} className="tok-cmt">
          {text}
        </span>,
      );
    } else if (
      text.startsWith('"') ||
      text.startsWith("'") ||
      text.startsWith('f"') ||
      text.startsWith("f'")
    ) {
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
    } else if (PY_BUILTINS.has(text)) {
      tokens.push(
        <span key={key++} className="tok-fn">
          {text}
        </span>,
      );
    } else if (PY_KEYWORDS.has(text)) {
      tokens.push(
        <span key={key++} className="tok-kw">
          {text}
        </span>,
      );
    } else {
      tokens.push(text);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < code.length) {
    tokens.push(code.slice(lastIndex));
  }
  return tokens;
}

function nowTime(): string {
  return new Date().toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

type PythonPracticeProps = {
  onSubmitPython?: (file: File, notes: string) => void;
  initialCode?: { code: string; fileName: string; isNotebook?: boolean } | null;
  onConsumeInitialCode?: () => void;
  dataFiles?: { title: string; url: string; type?: string }[];
};

let nextPyId = 2;

export function PythonPractice({
  onSubmitPython,
  initialCode = null,
  onConsumeInitialCode,
  dataFiles = [],
}: PythonPracticeProps) {
  const [engineState, setEngineState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [engineError, setEngineError] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  const [worksheets, setWorksheets] = useState<PyWorksheet[]>(() => {
    if (initialCode && (initialCode.isNotebook || /\.ipynb$/i.test(initialCode.fileName))) {
      try {
        const cells = parseIpynbCells(initialCode.code);
        return [
          {
            id: 'py-1',
            name: initialCode.fileName.replace(/\.(py|ipynb)$/i, '') || 'notebook',
            code: '',
            dirty: true,
            kind: 'notebook',
            cells,
          },
        ];
      } catch {
        // Fallback to script mode if notebook JSON is malformed
      }
    }
    return [
      {
        id: 'py-1',
        name: initialCode?.fileName
          ? initialCode.fileName.replace(/\.(py|ipynb)$/i, '')
          : 'script_1',
        code: initialCode?.code ?? PYTHON_DEFAULT_CODE,
        dirty: Boolean(initialCode?.code),
        kind: 'script',
      },
    ];
  });
  const [activeWsId, setActiveWsId] = useState('py-1');

  const [outputTab, setOutputTab] = useState<OutputTab>('output');
  const [runResult, setRunResult] = useState<PythonRunResult | null>(null);
  const [runError, setRunError] = useState('');
  const [toast, setToast] = useState('');

  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const [difficulty, setDifficulty] = useState<DifficultyFilter>('All');
  const [guideFilter, setGuideFilter] = useState<GuideFilter>('All');
  const [guideSearch, setGuideSearch] = useState('');
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [editorPct, setEditorPct] = useState(48);
  const [isResizing, setIsResizing] = useState(false);

  const pyRef = useRef<PyodideInterface | null>(null);
  const fileUploadInputRef = useRef<HTMLInputElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const initialRunDoneRef = useRef(false);

  const activeWs = worksheets.find((w) => w.id === activeWsId) ?? worksheets[0];
  const highlightedCode = useMemo(() => highlightPython(activeWs.code), [activeWs.code]);
  const lineCount = useMemo(
    () => Math.max(1, activeWs.code.split('\n').length),
    [activeWs.code],
  );

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    const isNb = Boolean(initialCode.isNotebook || /\.ipynb$/i.test(initialCode.fileName));
    const baseName =
      initialCode.fileName.replace(/\.(py|ipynb)$/i, '').trim() || `script_${nextPyId}`;

    let parsedCells: NotebookCellItem[] | undefined;
    if (isNb) {
      try {
        parsedCells = parseIpynbCells(initialCode.code);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to parse .ipynb notebook.');
        onConsumeInitialCode?.();
        return;
      }
    }

    setWorksheets((current) => {
      const existing = current.find(
        (ws) =>
          ws.name === baseName &&
          (isNb ? ws.kind === 'notebook' : ws.code === initialCode.code),
      );
      if (existing) {
        setActiveWsId(existing.id);
        return current;
      }
      const nextWs: Omit<PyWorksheet, 'id'> = isNb
        ? { name: baseName, code: '', dirty: false, kind: 'notebook', cells: parsedCells }
        : { name: baseName, code: initialCode.code, dirty: true, kind: 'script' };

      if (
        current.length === 1 &&
        !current[0].dirty &&
        current[0].kind !== 'notebook' &&
        current[0].code === PYTHON_DEFAULT_CODE
      ) {
        setActiveWsId(current[0].id);
        return [{ id: current[0].id, ...nextWs }];
      }
      const id = `py-${nextPyId++}`;
      setActiveWsId(id);
      return [...current, { id, ...nextWs }];
    });
    notify(`Opened "${initialCode.fileName}" in Python Studio.`);
    onConsumeInitialCode?.();
  }, [initialCode, notify, onConsumeInitialCode]);

  const pushLog = useCallback((level: LogEntry['level'], message: string) => {
    setLogs((current) => [
      { id: `${Date.now()}-${Math.random()}`, time: nowTime(), level, message },
      ...current.slice(0, 49),
    ]);
  }, []);

  const [mountedFiles, setMountedFiles] = useState<string[]>([]);
  const mountedUrlsRef = useRef<Set<string>>(new Set());
  const mountPromiseRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    const py = pyRef.current;
    if (engineState !== 'ready' || !py || dataFiles.length === 0) return;

    const pending = dataFiles.filter((f) => !mountedUrlsRef.current.has(f.url));
    if (pending.length === 0) return;

    let cancelled = false;
    const job = (async () => {
      for (const file of pending) {
        if (cancelled) return;
        const fileName = extractOriginalFileName(file);
        try {
          const res = await fetch(file.url);
          if (!res.ok) continue;
          const buffer = await res.arrayBuffer();
          if (cancelled) return;
          mountFileInPyodide(py, fileName, new Uint8Array(buffer));
          mountedUrlsRef.current.add(file.url);
          setMountedFiles((prev) => (prev.includes(fileName) ? prev : [...prev, fileName]));
          pushLog('info', `Mounted class file "${fileName}" in working directory`);
        } catch {
          // Ignore individual data file fetch errors so notebook still runs
        }
      }
    })();
    mountPromiseRef.current = job;
    return () => {
      cancelled = true;
    };
  }, [engineState, dataFiles, pushLog]);

  const executeCode = useCallback(
    async (codeToRun: string) => {
      const py = pyRef.current;
      if (!py) {
        notify('Python runtime is still loading...');
        return;
      }

      setIsRunning(true);
      setRunError('');
      setOutputTab('output');

      try {
        await mountPromiseRef.current;
        const res = await runPythonCode(py, codeToRun);
        setRunResult(res);
        pushLog('ok', `Executed in ${res.durationMs} ms`);
        setHistory((current) => [
          {
            id: `${Date.now()}-${Math.random()}`,
            code: codeToRun,
            time: nowTime(),
            status: 'ok',
            durationMs: res.durationMs,
          },
          ...current.slice(0, 29),
        ]);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Python execution failed.';
        setRunError(message);
        pushLog('err', message.split('\n').pop() ?? message);
        setHistory((current) => [
          {
            id: `${Date.now()}-${Math.random()}`,
            code: codeToRun,
            time: nowTime(),
            status: 'err',
            error: message,
          },
          ...current.slice(0, 29),
        ]);
      } finally {
        setIsRunning(false);
      }
    },
    [notify, pushLog],
  );

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        const py = await getPyodideRuntime();
        if (cancelled) return;
        pyRef.current = py;
        setEngineState('ready');
        setEngineError('');
        pushLog('info', 'Python 3.12 WebAssembly runtime ready.');

        if (
          !initialRunDoneRef.current &&
          activeWs.kind !== 'notebook' &&
          activeWs.code.trim().length > 0
        ) {
          initialRunDoneRef.current = true;
          const res = await runPythonCode(py, activeWs.code);
          if (!cancelled) {
            setRunResult(res);
            pushLog('ok', `Initial script ran in ${res.durationMs} ms`);
          }
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Failed to load Python runtime.';
        setEngineState('error');
        setEngineError(msg);
        pushLog('err', msg);
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushLog]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const updateActiveCode = (nextCode: string, dirty = true) => {
    setWorksheets((current) =>
      current.map((ws) => (ws.id === activeWs.id ? { ...ws, code: nextCode, dirty } : ws)),
    );
  };

  const handleUploadScript = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (/\.(csv|tsv|json|xlsx|xls|txt|parquet)$/i.test(file.name)) {
      const py = pyRef.current;
      if (!py) {
        notify('Python runtime is still loading...');
        return;
      }
      const buffer = await file.arrayBuffer();
      mountFileInPyodide(py, file.name, new Uint8Array(buffer));
      setMountedFiles((prev) => (prev.includes(file.name) ? prev : [...prev, file.name]));
      pushLog('info', `Mounted data file "${file.name}" in working directory`);
      notify(`Mounted "${file.name}" — ready for pd.read_csv("${file.name}").`);
      return;
    }

    const rawText = await file.text();
    const id = `py-${nextPyId++}`;
    const baseName =
      file.name.replace(/\.(py|ipynb)$/i, '') || `script_${worksheets.length + 1}`;

    if (/\.ipynb$/i.test(file.name)) {
      try {
        const cells = parseIpynbCells(rawText);
        setWorksheets((current) => [
          ...current,
          { id, name: baseName, code: '', dirty: false, kind: 'notebook', cells },
        ]);
        setActiveWsId(id);
        notify(`Loaded notebook "${file.name}" into new tab.`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Unable to parse .ipynb notebook.');
      }
      return;
    }

    setWorksheets((current) => [
      ...current,
      { id, name: baseName, code: rawText, dirty: true, kind: 'script' },
    ]);
    setActiveWsId(id);
    notify(`Loaded "${file.name}" into new tab.`);
  };

  const addWorksheet = () => {
    const id = `py-${nextPyId++}`;
    const name = `script_${worksheets.length + 1}`;
    const starter = `# ${name}.py\nprint("Hello from Python Studio!")\n`;
    setWorksheets((current) => [...current, { id, name, code: starter, dirty: false }]);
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

  const syncEditorScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const insertAtCursor = (snippet: string) => {
    const ta = textareaRef.current;
    if (!ta) {
      updateActiveCode(`${activeWs.code.trimEnd()}\n\n${snippet}`);
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const next = activeWs.code.slice(0, start) + snippet + activeWs.code.slice(end);
    updateActiveCode(next);
    window.requestAnimationFrame(() => {
      ta.focus();
      const pos = start + snippet.length;
      ta.setSelectionRange(pos, pos);
    });
  };

  const toggleLineComment = () => {
    const ta = textareaRef.current;
    const code = activeWs.code;
    if (!ta) return;

    const selStart = ta.selectionStart;
    const selEnd = ta.selectionEnd;
    const lineStart = code.lastIndexOf('\n', Math.max(0, selStart - 1)) + 1;
    const lineEndIdx = code.indexOf('\n', selEnd);
    const lineEnd = lineEndIdx === -1 ? code.length : lineEndIdx;

    const selectedBlock = code.slice(lineStart, lineEnd);
    const lines = selectedBlock.split('\n');
    const allCommented = lines.every((line) => line.trim() === '' || /^\s*#/.test(line));

    let firstDelta = 0;
    let totalDelta = 0;
    const updatedLines = lines.map((line, index) => {
      if (line.trim() === '') return line;
      if (allCommented) {
        const nextLine = line.replace(/^(\s*)#\s?/, '$1');
        const diff = nextLine.length - line.length;
        if (index === 0) firstDelta = diff;
        totalDelta += diff;
        return nextLine;
      }
      const nextLine = `# ${line}`;
      if (index === 0) firstDelta = 2;
      totalDelta += 2;
      return nextLine;
    });

    const nextCode = code.slice(0, lineStart) + updatedLines.join('\n') + code.slice(lineEnd);
    updateActiveCode(nextCode);

    window.requestAnimationFrame(() => {
      ta.focus();
      if (selStart === selEnd) {
        const nextPos = Math.max(lineStart, selStart + firstDelta);
        ta.setSelectionRange(nextPos, nextPos);
      } else {
        ta.setSelectionRange(
          Math.max(lineStart, selStart + firstDelta),
          Math.max(lineStart, selEnd + totalDelta),
        );
      }
    });
  };

  const handleEditorKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      void executeCode(activeWs.code);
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
      const next = activeWs.code.slice(0, start) + '    ' + activeWs.code.slice(end);
      updateActiveCode(next);
      window.requestAnimationFrame(() => {
        el.setSelectionRange(start + 4, start + 4);
      });
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(label);
    } catch {
      notify('Copy not permitted by browser.');
    }
  };

  const buildScriptFileName = () => {
    const rawName = activeWs.name
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-|-$/g, '');
    return `${rawName || 'script'}.py`;
  };

  const handleDownloadPy = () => {
    const fileName = buildScriptFileName();
    const blob = new Blob([`${activeWs.code.trimEnd()}\n`], {
      type: 'text/x-python;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    notify(`Downloaded "${fileName}".`);
  };

  const handleSendToSubmissions = () => {
    const content = activeWs.code.trim();
    if (!content) {
      notify('Write a Python script before submitting.');
      return;
    }
    if (!onSubmitPython) return;
    const fileName = buildScriptFileName();
    const file = new File([`${content}\n`], fileName, { type: 'text/x-python' });
    const summaryNote = activeChallenge
      ? `Submitted from Python Studio (Challenge: ${activeChallenge.title}).`
      : 'Submitted from Python Studio.';
    onSubmitPython(file, summaryNote);
  };

  const combinedOutput = useMemo(() => {
    if (!runResult) return '';
    const parts: string[] = [];
    if (runResult.stdout) parts.push(runResult.stdout.trimEnd());
    if (runResult.stderr) parts.push(`[stderr]\n${runResult.stderr.trimEnd()}`);
    if (runResult.resultText !== null) parts.push(`>>> ${runResult.resultText}`);
    return parts.join('\n') || '(Executed with no printed output)';
  }, [runResult]);

  const handleExportTxt = () => {
    if (!runResult && !runError) return;
    const text = runError || combinedOutput;
    const blob = new Blob([`${text}\n`], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeWs.name}-output.txt`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Output exported (.txt).');
  };

  const handleExportJson = () => {
    if (!runResult && !runError) return;
    const payload = {
      script: buildScriptFileName(),
      status: runError ? 'error' : 'ok',
      durationMs: runResult?.durationMs ?? null,
      stdout: runResult?.stdout ?? '',
      stderr: runResult?.stderr ?? '',
      lastValue: runResult?.resultText ?? null,
      error: runError || null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeWs.name}-output.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Output exported (.json).');
  };

  const handleExportIpynb = () => {
    const outputs: Array<Record<string, unknown>> = [];
    if (runResult?.stdout) {
      outputs.push({
        output_type: 'stream',
        name: 'stdout',
        text: runResult.stdout.split('\n').map((line, i, arr) =>
          i < arr.length - 1 ? `${line}\n` : line,
        ),
      });
    }
    if (runResult?.resultText !== null && runResult?.resultText !== undefined) {
      outputs.push({
        output_type: 'execute_result',
        execution_count: 1,
        data: { 'text/plain': [runResult.resultText] },
        metadata: {},
      });
    }
    if (runError) {
      outputs.push({
        output_type: 'error',
        ename: 'RuntimeError',
        evalue: runError.split('\n').pop() ?? runError,
        traceback: runError.split('\n'),
      });
    }

    const notebook = {
      nbformat: 4,
      nbformat_minor: 5,
      metadata: {
        kernelspec: {
          display_name: 'Python 3',
          language: 'python',
          name: 'python3',
        },
        language_info: { name: 'python', version: '3.12' },
      },
      cells: [
        {
          cell_type: 'code',
          execution_count: runResult || runError ? 1 : null,
          metadata: {},
          outputs,
          source: activeWs.code.split('\n').map((line, i, arr) =>
            i < arr.length - 1 ? `${line}\n` : line,
          ),
        },
      ],
    };

    const blob = new Blob([JSON.stringify(notebook, null, 2)], {
      type: 'application/x-ipynb+json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeWs.name}.ipynb`;
    link.click();
    URL.revokeObjectURL(url);
    notify(`Exported "${activeWs.name}.ipynb".`);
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

    const onPointerMove = (moveEvent: PointerEvent) => updateSplit(moveEvent.clientY);
    const onPointerUp = () => {
      setIsResizing(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const filteredChallenges = useMemo(
    () =>
      difficulty === 'All'
        ? PYTHON_CHALLENGES
        : PYTHON_CHALLENGES.filter((ch) => ch.difficulty === difficulty),
    [difficulty],
  );

  const filteredGuide = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    return PYTHON_GUIDE_ITEMS.filter((item) => {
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

  const loadChallenge = (ch: PythonChallenge) => {
    setActiveChallengeId(ch.id);
    updateActiveCode(ch.code);
    void executeCode(ch.code);
  };

  const loadGuideExample = (item: PythonGuideItem) => {
    updateActiveCode(item.exampleCode);
    void executeCode(item.exampleCode);
  };

  const handleExportGuide = () => {
    const lines = [
      '# Python Built-in Functions & Methods Reference',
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
    link.download = 'python-functions-guide.md';
    link.click();
    URL.revokeObjectURL(url);
    notify('Exported Python reference (.md).');
  };

  const activeChallenge = PYTHON_CHALLENGES.find((c) => c.id === activeChallengeId) ?? null;

  return (
    <div className={`sql-studio-wrap ${isFullscreen ? 'is-fullscreen' : ''}`}>
      <div className={`sql-studio ${isDark ? 'is-dark' : ''}`}>
        {/* Top Toolbar */}
        <header className="ss-topbar">
          <div className="ss-brand">
            <IconTerminal size={16} />
            <strong>Python Studio</strong>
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
              Python 3.12 · {engineState}
            </span>
            {mountedFiles.length > 0 && (
              <span
                className="ss-engine-pill"
                title={`Available in current directory: ${mountedFiles.join(', ')}`}
              >
                {mountedFiles.length === 1
                  ? mountedFiles[0]
                  : `${mountedFiles.length} data files`}
              </span>
            )}
          </div>

          <div className="ss-topbar-actions">
            <button
              type="button"
              className={`ss-tool-btn ${outputTab === 'challenges' ? 'is-active' : ''}`}
              onClick={() =>
                setOutputTab((tab) => (tab === 'challenges' ? 'output' : 'challenges'))
              }
              title="Python Challenges"
            >
              Challenges
            </button>

            <button
              type="button"
              className={`ss-tool-btn ${outputTab === 'guide' ? 'is-active' : ''}`}
              onClick={() => setOutputTab((tab) => (tab === 'guide' ? 'output' : 'guide'))}
              title="Python Built-in Functions & Guide"
            >
              Guide
            </button>

            <input
              ref={fileUploadInputRef}
              type="file"
              accept=".py,.ipynb,.csv,.tsv,.json,.xlsx,.xls,.txt"
              hidden
              onChange={(e) => void handleUploadScript(e)}
            />
            <button
              type="button"
              className="ss-tool-btn"
              onClick={() => fileUploadInputRef.current?.click()}
              title="Upload a .py, .ipynb, or data file (.csv, .xlsx, .json)"
            >
              <IconUpload size={13} />
              Upload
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

        {/* Main Studio Body (Full-width Editor + Terminal) */}
        <div className="ss-body is-single-pane">
          <div
            className={`ss-workspace${activeWs.kind === 'notebook' ? ' is-notebook-workspace' : ''}`}
            ref={workspaceRef}
            style={{ '--ss-editor-pct': `${editorPct}%` } as React.CSSProperties}
          >
            <section className={`ss-editor-pane${activeWs.kind === 'notebook' ? ' is-notebook-pane' : ''}`}>
              <div className="ss-tabs" role="tablist" aria-label="Python scripts">
                {worksheets.map((ws) => (
                  <div
                    key={ws.id}
                    className={`ss-tab ${ws.id === activeWs.id ? 'active' : ''}`}
                    role="tab"
                    aria-selected={ws.id === activeWs.id}
                    onClick={() => setActiveWsId(ws.id)}
                  >
                    <span>
                      {ws.name}.{ws.kind === 'notebook' ? 'ipynb' : 'py'}
                      {ws.dirty ? ' •' : ''}
                    </span>
                    {worksheets.length > 1 && (
                      <button
                        type="button"
                        className="ss-tab-close"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeWorksheet(ws.id);
                        }}
                        aria-label={`Close ${ws.name}`}
                      >
                        <IconClose size={11} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="ss-tab-add"
                  onClick={addWorksheet}
                  title="New Python script"
                  aria-label="New Python script"
                >
                  <IconPlus size={14} />
                </button>
              </div>

              {activeWs.kind === 'notebook' && activeWs.cells ? (
                <NotebookView
                  fileName={`${activeWs.name}.ipynb`}
                  cells={activeWs.cells}
                  engineReady={engineState === 'ready'}
                  mountedFiles={mountedFiles}
                  onChangeCells={(nextCells) => {
                    setWorksheets((current) =>
                      current.map((ws) =>
                        ws.id === activeWs.id
                          ? { ...ws, cells: nextCells, dirty: true }
                          : ws,
                      ),
                    );
                  }}
                  onRunCellCode={async (code) => {
                    const py = pyRef.current;
                    if (!py) throw new Error('Python runtime is still loading...');
                    await mountPromiseRef.current;
                    const res = await runPythonCode(py, code);
                    pushLog('ok', `Notebook cell executed in ${res.durationMs} ms`);
                    return res;
                  }}
                  onExportIpynb={() => {
                    const json = serializeNotebookCells(activeWs.cells ?? []);
                    const blob = new Blob([json], {
                      type: 'application/x-ipynb+json;charset=utf-8;',
                    });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `${activeWs.name}.ipynb`;
                    link.click();
                    URL.revokeObjectURL(url);
                    notify(`Exported "${activeWs.name}.ipynb".`);
                  }}
                  onSubmitIpynb={
                    onSubmitPython
                      ? () => {
                          const json = serializeNotebookCells(activeWs.cells ?? []);
                          const fileName = `${activeWs.name}.ipynb`;
                          const file = new File([json], fileName, {
                            type: 'application/x-ipynb+json',
                          });
                          onSubmitPython(
                            file,
                            `Submitted Jupyter Notebook ${fileName} from Python Studio.`,
                          );
                        }
                      : undefined
                  }
                />
              ) : (
                <>
              <div className="ss-editor-toolbar">
                <div className="ss-editor-toolbar-left">
                  <button
                    type="button"
                    className="ss-run-btn"
                    onClick={() => void executeCode(activeWs.code)}
                    disabled={engineState !== 'ready' || isRunning}
                  >
                    <IconPlay size={13} />
                    {isRunning ? 'Running...' : 'Run Python'}
                  </button>

                  <button
                    type="button"
                    className="ss-tool-btn"
                    onClick={toggleLineComment}
                    title="Comment or uncomment selected lines (Ctrl+/)"
                  >
                    # Comment
                  </button>

                  <button
                    type="button"
                    className="ss-tool-btn"
                    onClick={() => updateActiveCode(PYTHON_DEFAULT_CODE, false)}
                  >
                    Reset script
                  </button>

                  <button
                    type="button"
                    className="ss-tool-btn"
                    onClick={handleDownloadPy}
                    title="Download active script as .py file"
                  >
                    <IconDownload size={13} />
                    .py
                  </button>

                  {onSubmitPython && (
                    <button
                      type="button"
                      className="ss-tool-btn is-active"
                      onClick={handleSendToSubmissions}
                      title="Attach this .py script and send to Submissions"
                    >
                      <IconUpload size={12} />
                      Submit .py
                    </button>
                  )}
                </div>

                <span className="ss-shortcut-hint">Ctrl+/ · Ctrl+Enter</span>
              </div>

              {activeChallenge && (
                <div className="ss-challenge-banner">
                  <div>
                    <strong>{activeChallenge.title}</strong>
                    <span>{activeChallenge.objective}</span>
                  </div>
                  <button
                    type="button"
                    className="ss-mini-btn"
                    onClick={() => setActiveChallengeId(null)}
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <div className="ss-code-shell">
                <div className="ss-gutter" ref={gutterRef} aria-hidden="true">
                  {Array.from({ length: lineCount }, (_, idx) => (
                    <div key={idx}>{idx + 1}</div>
                  ))}
                </div>

                <div className="ss-code-stage">
                  <pre className="ss-code-highlight" ref={highlightRef} aria-hidden="true">
                    {highlightedCode}
                    {'\n'}
                  </pre>
                  <textarea
                    ref={textareaRef}
                    className="ss-code-input"
                    value={activeWs.code}
                    onChange={(e) => updateActiveCode(e.target.value)}
                    onScroll={syncEditorScroll}
                    onKeyDown={handleEditorKeyDown}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    autoCorrect="off"
                    aria-label="Python code editor"
                  />
                </div>
              </div>
                </>
              )}
            </section>

            {activeWs.kind !== 'notebook' && (
              <>
            <div
              className={`ss-split-handle ${isResizing ? 'is-dragging' : ''}`}
              role="separator"
              aria-orientation="horizontal"
              aria-label="Resize Python editor and terminal pane"
              aria-valuemin={22}
              aria-valuemax={76}
              aria-valuenow={Math.round(editorPct)}
              tabIndex={0}
              title="Drag to resize editor & terminal · Double-click to reset"
              onPointerDown={handleSplitPointerDown}
              onDoubleClick={() => setEditorPct(48)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setEditorPct((p) => Math.max(22, p - 4));
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setEditorPct((p) => Math.min(76, p + 4));
                } else if (e.key === 'Home') {
                  e.preventDefault();
                  setEditorPct(48);
                }
              }}
            />

            {/* Terminal & Workbench */}
            <section className="ss-results-pane">
              <div className="ss-results-tabs" role="tablist" aria-label="Python output tabs">
                {(
                  [
                    ['output', 'Terminal'],
                    ['challenges', `Challenges (${PYTHON_CHALLENGES.length})`],
                    ['guide', `Python Guide (${PYTHON_GUIDE_ITEMS.length})`],
                    ['logs', `Execution logs (${logs.length})`],
                    ['history', `Run history (${history.length})`],
                  ] as Array<[OutputTab, string]>
                ).map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    role="tab"
                    aria-selected={outputTab === key}
                    className={`ss-res-tab ${outputTab === key ? 'active' : ''}`}
                    onClick={() => setOutputTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {outputTab === 'output' && (
                <>
                  <div className="ss-status-bar">
                    <div className="ss-status-meta">
                      {engineError ? (
                        <span className="ss-status-err">Engine error: {engineError}</span>
                      ) : runError ? (
                        <span className="ss-status-err">● Runtime error</span>
                      ) : runResult ? (
                        <>
                          <i className="ss-engine-dot" />
                          <span>Executed · {runResult.durationMs} ms</span>
                        </>
                      ) : engineState === 'loading' ? (
                        <span>Loading Python 3.12 WebAssembly runtime...</span>
                      ) : (
                        <span>Ready — press Run Python or Ctrl+Enter</span>
                      )}
                    </div>

                    <div className="ss-result-actions">
                      <button
                        type="button"
                        className="ss-tool-btn"
                        disabled={!runResult && !runError}
                        onClick={() => {
                          setRunResult(null);
                          setRunError('');
                        }}
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        className="ss-tool-btn"
                        disabled={!combinedOutput && !runError}
                        onClick={() =>
                          void copyText(runError || combinedOutput, 'Output copied.')
                        }
                      >
                        <IconCopy size={12} />
                        Copy output
                      </button>
                      <button
                        type="button"
                        className="ss-tool-btn"
                        disabled={!runResult && !runError}
                        onClick={handleExportTxt}
                      >
                        <IconDownload size={12} />
                        Export TXT
                      </button>
                      <button
                        type="button"
                        className="ss-tool-btn"
                        disabled={!runResult && !runError}
                        onClick={handleExportJson}
                      >
                        <IconDownload size={12} />
                        Export JSON
                      </button>
                      <button
                        type="button"
                        className="ss-tool-btn"
                        onClick={handleExportIpynb}
                        title="Export script and terminal output as a Jupyter Notebook (.ipynb)"
                      >
                        <IconDownload size={12} />
                        Export .ipynb
                      </button>
                    </div>
                  </div>

                  <div className="py-console-wrap">
                    {runError ? (
                      <pre className="py-console py-err">{runError}</pre>
                    ) : runResult ? (
                      <pre className="py-console py-out">{combinedOutput}</pre>
                    ) : (
                      <div className="ss-empty-state">
                        <strong>
                          {engineState === 'loading'
                            ? 'Initializing Python 3.12...'
                            : 'No output yet'}
                        </strong>
                        <span>
                          {engineState === 'loading'
                            ? 'First load downloads the Python WebAssembly runtime (~6 MB cached by your browser).'
                            : 'Run your script with Ctrl+Enter to inspect stdout and return values.'}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              )}

              {outputTab === 'challenges' && (
                <div className="ss-panel-scroll">
                  <div className="ss-ch-filters">
                    {(['All', 'Basics', 'Intermediate', 'Advanced'] as DifficultyFilter[]).map(
                      (lvl) => (
                        <button
                          type="button"
                          key={lvl}
                          className={`ss-tool-btn ${difficulty === lvl ? 'is-active' : ''}`}
                          onClick={() => setDifficulty(lvl)}
                        >
                          {lvl}
                        </button>
                      ),
                    )}
                  </div>

                  <div className="ss-ch-grid">
                    {filteredChallenges.map((ch) => (
                      <article className="ss-ch-card" key={ch.id}>
                        <div className="ss-ch-top">
                          <span className={`ss-diff is-${ch.difficulty.toLowerCase()}`}>
                            {ch.difficulty}
                          </span>
                          <span className="ss-ch-db">PYTHON 3.12</span>
                        </div>
                        <strong>{ch.title}</strong>
                        <p>{ch.objective}</p>
                        <small>Hint: {ch.hint}</small>
                        <button
                          type="button"
                          className="ss-run-btn"
                          onClick={() => loadChallenge(ch)}
                        >
                          Load & run
                        </button>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {outputTab === 'guide' && (
                <div className="ss-panel-scroll">
                  <div className="ss-guide-toolbar">
                    <div className="ss-ch-filters">
                      {GUIDE_CATEGORIES.map((cat) => (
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
                        <IconSearch size={13} />
                        <input
                          type="text"
                          value={guideSearch}
                          onChange={(e) => setGuideSearch(e.target.value)}
                          placeholder="Filter functions & methods..."
                        />
                      </div>
                      <button
                        type="button"
                        className="ss-tool-btn"
                        onClick={handleExportGuide}
                        title="Export this built-in functions list as Markdown"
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
                </div>
              )}

              {outputTab === 'logs' && (
                <div className="ss-panel-scroll">
                  {logs.length === 0 ? (
                    <div className="ss-empty-state">
                      <strong>No logs yet</strong>
                      <span>Runtime initialization and execution events appear here.</span>
                    </div>
                  ) : (
                    <div className="ss-log-list">
                      {logs.map((entry) => (
                        <div key={entry.id} className={`ss-log-row is-${entry.level}`}>
                          <span className="ss-log-time">{entry.time}</span>
                          <span className="ss-log-msg">{entry.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {outputTab === 'history' && (
                <div className="ss-panel-scroll">
                  {history.length === 0 ? (
                    <div className="ss-empty-state">
                      <strong>No run history yet</strong>
                      <span>Executed Python scripts are recorded here for quick re-run.</span>
                    </div>
                  ) : (
                    <div className="ss-history-list">
                      {history.map((item) => (
                        <div key={item.id} className="ss-history-row">
                          <div className="ss-history-meta">
                            <span className={`ss-hist-status is-${item.status}`}>
                              {item.status === 'ok' ? 'OK' : 'ERROR'}
                            </span>
                            <span>{item.time}</span>
                            {item.durationMs !== undefined && <span>{item.durationMs} ms</span>}
                          </div>
                          <code>{item.code.split('\n').slice(0, 4).join('\n')}</code>
                          <button
                            type="button"
                            className="ss-mini-btn"
                            onClick={() => {
                              updateActiveCode(item.code);
                              void executeCode(item.code);
                            }}
                          >
                            Re-run
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
              </>
            )}
          </div>
        </div>

        {toast && <div className="ss-toast">{toast}</div>}
      </div>
    </div>
  );
}
