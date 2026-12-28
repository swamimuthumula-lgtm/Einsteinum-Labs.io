import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  createNotebookCellId,
  sanitizeNotebookCodeCell,
  type NotebookCellItem,
  type NotebookCellOutput,
} from '../lib/notebook';
import type { PythonRunResult } from '../lib/pythonEngine';
import {
  IconCheck,
  IconEdit,
  IconPlay,
  IconPlus,
  IconTrash,
  IconUpload,
  IconDownload,
} from './PortalIcons';

type NotebookViewProps = {
  fileName: string;
  cells: NotebookCellItem[];
  engineReady: boolean;
  mountedFiles?: string[];
  onChangeCells: (nextCells: NotebookCellItem[]) => void;
  onRunCellCode: (code: string) => Promise<PythonRunResult>;
  onExportIpynb: () => void;
  onSubmitIpynb?: () => void;
};

function renderInlineMarkdown(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith('`')) {
      parts.push(<code key={key++}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**')) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*')) {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = regex.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function renderMarkdownBlocks(source: string): ReactNode {
  const lines = source.split('\n');
  const nodes: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trimStart().startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      nodes.push(
        <pre key={key++} className="nb-md-code">
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = renderInlineMarkdown(headingMatch[2]);
      if (level === 1) nodes.push(<h1 key={key++}>{content}</h1>);
      else if (level === 2) nodes.push(<h2 key={key++}>{content}</h2>);
      else if (level === 3) nodes.push(<h3 key={key++}>{content}</h3>);
      else nodes.push(<h4 key={key++}>{content}</h4>);
      i++;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(<li key={i}>{renderInlineMarkdown(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>);
        i++;
      }
      nodes.push(<ul key={key++}>{items}</ul>);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(<li key={i}>{renderInlineMarkdown(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>);
        i++;
      }
      nodes.push(<ol key={key++}>{items}</ol>);
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const paraLines: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s+|```|\s*[-*]\s+|\s*\d+\.\s+)/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    nodes.push(<p key={key++}>{renderInlineMarkdown(paraLines.join(' '))}</p>);
  }

  return nodes.length > 0 ? nodes : <p className="nb-md-empty">Empty markdown cell (double-click to edit)</p>;
}

function AutoTextarea({
  value,
  onChange,
  onKeyDown,
  placeholder,
  className,
}: {
  value: string;
  onChange: (val: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(44, el.scrollHeight)}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      className={className}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      spellCheck={false}
      rows={1}
    />
  );
}

function buildDatasetSnippet(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    return `import pandas as pd\ndf = pd.read_excel("${fileName}")\ndf.head()`;
  }
  if (lower.endsWith('.json')) {
    return `import pandas as pd\ndf = pd.read_json("${fileName}")\ndf.head()`;
  }
  if (lower.endsWith('.tsv')) {
    return `import pandas as pd\ndf = pd.read_csv("${fileName}", sep="\\t")\ndf.head()`;
  }
  return `import pandas as pd\ndf = pd.read_csv("${fileName}")\ndf.head()`;
}

export function NotebookView({
  fileName,
  cells,
  engineReady,
  mountedFiles = [],
  onChangeCells,
  onRunCellCode,
  onExportIpynb,
  onSubmitIpynb,
}: NotebookViewProps) {
  const [activeCellId, setActiveCellId] = useState<string>(cells[0]?.id ?? '');
  const [editingMdIds, setEditingMdIds] = useState<Set<string>>(new Set());
  const [runningAll, setRunningAll] = useState(false);
  const execCounterRef = useRef(1);
  const cellsRef = useRef(cells);
  cellsRef.current = cells;

  useEffect(() => {
    if (!cells.some((c) => c.id === activeCellId)) {
      setActiveCellId(cells[0]?.id ?? '');
    }
  }, [cells, activeCellId]);

  const updateCell = useCallback(
    (cellId: string, patch: Partial<NotebookCellItem>) => {
      const next = cellsRef.current.map((c) => (c.id === cellId ? { ...c, ...patch } : c));
      cellsRef.current = next;
      onChangeCells(next);
    },
    [onChangeCells],
  );

  const runSingleCell = useCallback(
    async (cellId: string) => {
      const target = cellsRef.current.find((c) => c.id === cellId);
      if (!target || target.type !== 'code') return;

      const cleaned = sanitizeNotebookCodeCell(target.source).trim();
      if (!cleaned) {
        updateCell(cellId, { outputs: [], executionCount: execCounterRef.current++ });
        return;
      }

      updateCell(cellId, { running: true });
      try {
        const res = await onRunCellCode(cleaned);
        const outputs: NotebookCellOutput[] = [];
        if (res.stdout) outputs.push({ kind: 'stdout', text: res.stdout });
        if (res.stderr) outputs.push({ kind: 'stderr', text: res.stderr });
        if (res.images) {
          for (const b64 of res.images) {
            outputs.push({ kind: 'image', mime: 'image/png', data: b64 });
          }
        }
        if (res.resultText) outputs.push({ kind: 'result', text: res.resultText });

        updateCell(cellId, {
          running: false,
          executionCount: execCounterRef.current++,
          outputs,
          durationMs: res.durationMs,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Execution failed.';
        updateCell(cellId, {
          running: false,
          executionCount: execCounterRef.current++,
          outputs: [{ kind: 'error', text: message }],
        });
      }
    },
    [onRunCellCode, updateCell],
  );

  const runAllCells = async () => {
    if (runningAll) return;
    setRunningAll(true);
    try {
      const codeIds = cellsRef.current.filter((c) => c.type === 'code').map((c) => c.id);
      for (const id of codeIds) {
        await runSingleCell(id);
      }
    } finally {
      setRunningAll(false);
    }
  };

  const clearAllOutputs = () => {
    onChangeCells(
      cellsRef.current.map((c) => ({
        ...c,
        outputs: [],
        executionCount: null,
        durationMs: undefined,
      })),
    );
  };

  const addCellAfter = (afterId: string | null, type: 'code' | 'markdown') => {
    const newCell: NotebookCellItem = {
      id: createNotebookCellId(),
      type,
      source: type === 'markdown' ? '### Notes' : '',
      executionCount: null,
      outputs: [],
    };
    const list = [...cellsRef.current];
    const idx = afterId ? list.findIndex((c) => c.id === afterId) : list.length - 1;
    list.splice(idx + 1, 0, newCell);
    onChangeCells(list);
    setActiveCellId(newCell.id);
    if (type === 'markdown') {
      setEditingMdIds((prev) => new Set(prev).add(newCell.id));
    }
  };

  const insertDatasetCell = (dataFileName: string) => {
    const newCell: NotebookCellItem = {
      id: createNotebookCellId(),
      type: 'code',
      source: buildDatasetSnippet(dataFileName),
      executionCount: null,
      outputs: [],
    };
    const list = [...cellsRef.current];
    const idx = activeCellId ? list.findIndex((c) => c.id === activeCellId) : list.length - 1;
    list.splice(idx + 1, 0, newCell);
    onChangeCells(list);
    setActiveCellId(newCell.id);
  };

  const deleteCell = (cellId: string) => {
    if (cellsRef.current.length <= 1) return;
    const next = cellsRef.current.filter((c) => c.id !== cellId);
    onChangeCells(next);
  };

  const moveCell = (cellId: string, dir: -1 | 1) => {
    const list = [...cellsRef.current];
    const idx = list.findIndex((c) => c.id === cellId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
    const [item] = list.splice(idx, 1);
    list.splice(targetIdx, 0, item);
    onChangeCells(list);
  };

  const toggleMdEdit = (cellId: string, editing: boolean) => {
    setEditingMdIds((prev) => {
      const next = new Set(prev);
      if (editing) next.add(cellId);
      else next.delete(cellId);
      return next;
    });
  };

  const codeCount = cells.filter((c) => c.type === 'code').length;

  return (
    <div className="nb-workspace">
      <div className="nb-toolbar">
        <div className="nb-toolbar-left">
          <button
            type="button"
            className="ss-run-btn"
            disabled={!engineReady || runningAll}
            onClick={() => void runAllCells()}
          >
            <IconPlay size={13} />
            {runningAll ? 'Running all…' : 'Run All'}
          </button>

          <button
            type="button"
            className="ss-tool-btn"
            onClick={() => addCellAfter(activeCellId || null, 'code')}
          >
            <IconPlus size={13} /> Code
          </button>

          <button
            type="button"
            className="ss-tool-btn"
            onClick={() => addCellAfter(activeCellId || null, 'markdown')}
          >
            <IconPlus size={13} /> Markdown
          </button>

          <button
            type="button"
            className="ss-tool-btn"
            onClick={clearAllOutputs}
            title="Clear all cell outputs"
          >
            Clear
          </button>
        </div>

        <div className="nb-toolbar-right">
          <span className="nb-meta-pill" title={fileName}>
            {codeCount} {codeCount === 1 ? 'cell' : 'cells'}
          </span>

          <button
            type="button"
            className="ss-tool-btn"
            onClick={onExportIpynb}
            title={`Download ${fileName}`}
          >
            <IconDownload size={13} /> Export .ipynb
          </button>

          {onSubmitIpynb && (
            <button type="button" className="ss-submit-btn" onClick={onSubmitIpynb}>
              <IconUpload size={13} />
              Submit
            </button>
          )}
        </div>
      </div>

      {mountedFiles.length > 0 && (
        <div className="nb-datasets-bar">
          <span className="nb-datasets-label">Class datasets ready:</span>
          <div className="nb-datasets-list">
            {mountedFiles.map((dfName) => (
              <button
                key={dfName}
                type="button"
                className="nb-dataset-chip"
                onClick={() => insertDatasetCell(dfName)}
                title={`Insert a cell to load "${dfName}" with pandas`}
              >
                <span>{dfName}</span>
                <small>+ Load</small>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="nb-cells-scroll">
        {cells.map((cell, index) => {
          const isActive = cell.id === activeCellId;
          const isMdEditing = editingMdIds.has(cell.id);

          return (
            <div
              key={cell.id}
              className={`nb-cell ${cell.type === 'markdown' ? 'is-markdown' : 'is-code'} ${isActive ? 'is-active' : ''}`}
              onClick={() => setActiveCellId(cell.id)}
            >
              <div className="nb-cell-gutter">
                {cell.type === 'code' ? (
                  <>
                    <button
                      type="button"
                      className={`nb-cell-run ${cell.running ? 'is-running' : ''}`}
                      disabled={!engineReady || cell.running}
                      onClick={(e) => {
                        e.stopPropagation();
                        void runSingleCell(cell.id);
                      }}
                      title="Run cell (Shift+Enter)"
                      aria-label={`Run cell ${index + 1}`}
                    >
                      <IconPlay size={11} />
                    </button>
                    <span className="nb-exec-count">
                      [{cell.running ? '*' : (cell.executionCount ?? ' ')}]
                    </span>
                  </>
                ) : (
                  <span className="nb-md-badge">MD</span>
                )}
              </div>

              <div className="nb-cell-body">
                <div className="nb-cell-actions">
                  {cell.type === 'markdown' && (
                    <button
                      type="button"
                      className="nb-cell-act-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMdEdit(cell.id, !isMdEditing);
                      }}
                      title={isMdEditing ? 'Render markdown' : 'Edit markdown'}
                    >
                      {isMdEditing ? <IconCheck size={12} /> : <IconEdit size={12} />}
                    </button>
                  )}
                  <button
                    type="button"
                    className="nb-cell-act-btn"
                    disabled={index === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      moveCell(cell.id, -1);
                    }}
                    title="Move cell up"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="nb-cell-act-btn"
                    disabled={index === cells.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      moveCell(cell.id, 1);
                    }}
                    title="Move cell down"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="nb-cell-act-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      addCellAfter(cell.id, 'code');
                    }}
                    title="Insert code cell below"
                  >
                    <IconPlus size={12} />
                  </button>
                  {cells.length > 1 && (
                    <button
                      type="button"
                      className="nb-cell-act-btn is-danger"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCell(cell.id);
                      }}
                      title="Delete cell"
                    >
                      <IconTrash size={12} />
                    </button>
                  )}
                </div>

                {cell.type === 'markdown' ? (
                  isMdEditing ? (
                    <div className="nb-md-editor-wrap">
                      <AutoTextarea
                        className="nb-code-input"
                        value={cell.source}
                        onChange={(val) => updateCell(cell.id, { source: val })}
                        onKeyDown={(e) => {
                          if ((e.shiftKey || e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault();
                            toggleMdEdit(cell.id, false);
                          }
                        }}
                        placeholder="Write Markdown notes..."
                      />
                    </div>
                  ) : (
                    <div
                      className="nb-md-rendered"
                      onDoubleClick={() => toggleMdEdit(cell.id, true)}
                      title="Double-click to edit"
                    >
                      {renderMarkdownBlocks(cell.source)}
                    </div>
                  )
                ) : (
                  <>
                    <div className="nb-code-box">
                      <AutoTextarea
                        className="nb-code-input"
                        value={cell.source}
                        onChange={(val) => updateCell(cell.id, { source: val })}
                        onKeyDown={(e) => {
                          if ((e.shiftKey || e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault();
                            void runSingleCell(cell.id);
                            if (e.shiftKey && index < cells.length - 1) {
                              setActiveCellId(cells[index + 1].id);
                            }
                          } else if (e.key === 'Tab') {
                            e.preventDefault();
                            const el = e.currentTarget;
                            const start = el.selectionStart;
                            const end = el.selectionEnd;
                            const nextVal = `${cell.source.slice(0, start)}    ${cell.source.slice(end)}`;
                            updateCell(cell.id, { source: nextVal });
                            window.requestAnimationFrame(() => {
                              el.selectionStart = el.selectionEnd = start + 4;
                            });
                          }
                        }}
                        placeholder="# Write Python code for this cell (Shift+Enter to run)..."
                      />
                    </div>

                    {(cell.outputs.length > 0 || cell.durationMs !== undefined) && (
                      <div className="nb-cell-outputs">
                        {cell.outputs.map((out, outIdx) => {
                          if (out.kind === 'image' && out.data) {
                            return (
                              <div key={outIdx} className="nb-out-image">
                                <img
                                  src={`data:${out.mime || 'image/png'};base64,${out.data}`}
                                  alt="Notebook cell plot output"
                                />
                              </div>
                            );
                          }
                          if (out.kind === 'error') {
                            return (
                              <pre key={outIdx} className="nb-out-error">
                                {out.text}
                              </pre>
                            );
                          }
                          if (out.kind === 'stderr') {
                            return (
                              <pre key={outIdx} className="nb-out-stderr">
                                {out.text}
                              </pre>
                            );
                          }
                          if (out.kind === 'result') {
                            return (
                              <pre key={outIdx} className="nb-out-result">
                                {out.text}
                              </pre>
                            );
                          }
                          return (
                            <pre key={outIdx} className="nb-out-stdout">
                              {out.text}
                            </pre>
                          );
                        })}
                        {cell.durationMs !== undefined && (
                          <div className="nb-out-timing">Executed in {cell.durationMs} ms</div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
