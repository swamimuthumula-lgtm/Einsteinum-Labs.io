import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SubmissionRecord } from '../lib/customAuth';
import {
  IconCheck,
  IconClose,
  IconCopy,
  IconDatabase,
  IconDownload,
  IconFileText,
} from './PortalIcons';

type SubmissionPreviewModalProps = {
  submission: SubmissionRecord;
  isAdmin: boolean;
  onClose: () => void;
  onOpenInSqlStudio?: (sql: string, fileName: string) => void;
  onSaveReview?: (
    submission: SubmissionRecord,
    status: SubmissionRecord['status'],
    feedback: string,
  ) => Promise<void>;
};

const TEXT_EXTENSIONS = new Set(['.sql', '.py', '.md', '.txt', '.json', '.csv', '.ipynb']);

function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusMeta(status: SubmissionRecord['status']) {
  if (status === 'reviewed') return { label: 'Reviewed', cls: 'green' };
  if (status === 'in_review') return { label: 'In review', cls: 'blue' };
  if (status === 'needs_revision') return { label: 'Needs revision', cls: 'red' };
  return { label: 'Submitted', cls: 'yellow' };
}

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'CROSS', 'ON',
  'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'AS', 'GROUP', 'BY', 'ORDER', 'ASC', 'DESC', 'HAVING',
  'LIMIT', 'OFFSET', 'DISTINCT', 'UNION', 'ALL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'WITH',
  'OVER', 'PARTITION', 'BETWEEN', 'LIKE', 'EXISTS', 'CREATE', 'TABLE', 'INSERT', 'INTO', 'VALUES',
  'UPDATE', 'SET', 'DELETE', 'DROP', 'ALTER', 'ADD', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES',
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'COALESCE', 'ROW_NUMBER', 'RANK', 'DENSE_RANK',
  'LAG', 'LEAD', 'CAST', 'TRUE', 'FALSE',
]);

const PY_KEYWORDS = new Set([
  'def', 'class', 'import', 'from', 'as', 'return', 'if', 'elif', 'else', 'for', 'while', 'try',
  'except', 'finally', 'with', 'in', 'not', 'and', 'or', 'is', 'None', 'True', 'False', 'lambda',
  'yield', 'pass', 'break', 'continue', 'raise', 'async', 'await', 'print',
]);

function highlightCode(text: string, ext: string): ReactNode[] {
  if (ext !== '.sql' && ext !== '.py') return [text];

  const regex =
    ext === '.sql'
      ? /(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g
      : /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|'(?:\\.|[^'])*'|"(?:\\.|[^"])*"|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

  const nodes: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const tok = match[0];
    if (
      (ext === '.sql' && (tok.startsWith('--') || tok.startsWith('/*'))) ||
      (ext === '.py' && tok.startsWith('#'))
    ) {
      nodes.push(
        <span key={key++} className="pv-cmt">
          {tok}
        </span>,
      );
    } else if (tok.startsWith("'") || tok.startsWith('"')) {
      nodes.push(
        <span key={key++} className="pv-str">
          {tok}
        </span>,
      );
    } else if (/^\d/.test(tok)) {
      nodes.push(
        <span key={key++} className="pv-num">
          {tok}
        </span>,
      );
    } else if (
      (ext === '.sql' && SQL_KEYWORDS.has(tok.toUpperCase())) ||
      (ext === '.py' && PY_KEYWORDS.has(tok))
    ) {
      nodes.push(
        <span key={key++} className="pv-kw">
          {tok}
        </span>,
      );
    } else {
      nodes.push(tok);
    }
    last = regex.lastIndex;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows.slice(0, 201);
}

type NotebookCell = {
  cell_type?: string;
  source?: string | string[];
  execution_count?: number | null;
};

function parseNotebook(text: string): NotebookCell[] | null {
  try {
    const parsed = JSON.parse(text) as { cells?: NotebookCell[] };
    return Array.isArray(parsed.cells) ? parsed.cells : null;
  } catch {
    return null;
  }
}

export function SubmissionPreviewModal({
  submission,
  isAdmin,
  onClose,
  onOpenInSqlStudio,
  onSaveReview,
}: SubmissionPreviewModalProps) {
  const ext = getExt(submission.file_name);
  const canFetchText = TEXT_EXTENSIONS.has(ext) && Boolean(submission.download_url);
  const isPdf = ext === '.pdf' && Boolean(submission.download_url);

  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(canFetchText);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [csvRaw, setCsvRaw] = useState(false);

  const [status, setStatus] = useState<SubmissionRecord['status']>(submission.status);
  const [feedback, setFeedback] = useState(submission.feedback ?? '');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!canFetchText || !submission.download_url) return;
    let cancelled = false;

    const loadFile = async () => {
      try {
        const res = await fetch(submission.download_url!);
        if (!res.ok) throw new Error(`Could not load file (HTTP ${res.status}).`);
        const text = await res.text();
        if (!cancelled) {
          setContent(text);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to preview file.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadFile();
    return () => {
      cancelled = true;
    };
  }, [canFetchText, submission.download_url]);

  const lines = useMemo(() => (content ? content.split('\n') : []), [content]);
  const highlighted = useMemo(
    () => (content ? highlightCode(content, ext) : []),
    [content, ext],
  );
  const csvRows = useMemo(
    () => (ext === '.csv' && content ? parseCsvRows(content) : []),
    [content, ext],
  );
  const notebookCells = useMemo(
    () => (ext === '.ipynb' && content ? parseNotebook(content) : null),
    [content, ext],
  );

  const handleCopy = async () => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked.
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveReview) return;
    setSavingReview(true);
    setReviewMsg('');
    try {
      await onSaveReview(submission, status, feedback);
      setReviewMsg('Review saved.');
    } catch (err) {
      setReviewMsg(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSavingReview(false);
    }
  };

  const meta = statusMeta(status);

  return (
    <div
      className="portal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sub-preview-title"
      onClick={onClose}
    >
      <div className="portal-modal sub-preview-modal" onClick={(e) => e.stopPropagation()}>
        <header className="portal-modal-head sub-preview-head">
          <div className="sub-preview-title-wrap">
            <span className="sub-file-badge">{(ext.slice(1) || 'FILE').toUpperCase()}</span>
            <div className="sub-preview-heading">
              <div className="sub-item-title-row">
                <h2 id="sub-preview-title">{submission.file_name}</h2>
                <span className={`portal-chip ${meta.cls}`}>{meta.label}</span>
              </div>
              <p>
                {submission.users?.full_name || submission.users?.email
                  ? `${submission.users.full_name || submission.users.email} · `
                  : ''}
                {submission.courses?.title ?? 'Course'}
                {submission.course_modules
                  ? ` · M${String(submission.course_modules.module_number).padStart(2, '0')}`
                  : ''}
                {submission.course_topics ? ` · ${submission.course_topics.title}` : ''}
                {` · ${formatBytes(submission.file_size)}`}
              </p>
            </div>
          </div>

          <div className="sub-preview-actions">
            {ext === '.sql' && content && onOpenInSqlStudio && (
              <button
                type="button"
                className="portal-secondary portal-btn-sm"
                onClick={() => onOpenInSqlStudio(content, submission.file_name)}
              >
                <IconDatabase size={13} /> Run in SQL Studio
              </button>
            )}
            {ext === '.csv' && content && (
              <button
                type="button"
                className="portal-secondary portal-btn-sm"
                onClick={() => setCsvRaw((v) => !v)}
              >
                {csvRaw ? 'Table view' : 'Raw text'}
              </button>
            )}
            {content !== null && (
              <button
                type="button"
                className="portal-secondary portal-btn-sm"
                onClick={() => void handleCopy()}
              >
                {copied ? <IconCheck size={13} /> : <IconCopy size={13} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
            {submission.download_url && (
              <a
                className="portal-primary portal-btn-sm"
                href={submission.download_url}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <IconDownload size={13} /> Download
              </a>
            )}
            <button
              type="button"
              className="portal-modal-close"
              onClick={onClose}
              aria-label="Close preview"
            >
              <IconClose size={16} />
            </button>
          </div>
        </header>

        <div className="sub-preview-body">
          {submission.notes && (
            <div className="sub-notes">
              <span>Student note:</span> {submission.notes}
            </div>
          )}

          {loading ? (
            <div className="sub-preview-state">Loading file preview…</div>
          ) : error ? (
            <div className="v2-form-error" role="alert">
              {error}
            </div>
          ) : isPdf ? (
            <iframe
              className="sub-pdf-frame"
              src={submission.download_url!}
              title={submission.file_name}
            />
          ) : ext === '.csv' && !csvRaw && csvRows.length > 0 ? (
            <div className="sub-csv-wrap">
              <table className="sub-csv-table">
                <thead>
                  <tr>
                    <th>#</th>
                    {csvRows[0].map((col, idx) => (
                      <th key={idx}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {csvRows.slice(1).map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td className="sub-csv-num">{rIdx + 1}</td>
                      {csvRows[0].map((_, cIdx) => (
                        <td key={cIdx}>{row[cIdx] ?? ''}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : ext === '.ipynb' && notebookCells ? (
            <div className="sub-notebook">
              {notebookCells.map((cell, idx) => {
                const src = Array.isArray(cell.source)
                  ? cell.source.join('')
                  : typeof cell.source === 'string'
                    ? cell.source
                    : '';
                const isCode = cell.cell_type === 'code';
                return (
                  <div className={`sub-nb-cell ${isCode ? 'is-code' : 'is-md'}`} key={idx}>
                    <div className="sub-nb-label">
                      {isCode
                        ? `Code [${cell.execution_count ?? ' '}]`
                        : 'Markdown'}
                    </div>
                    <pre>{isCode ? highlightCode(src, '.py') : src}</pre>
                  </div>
                );
              })}
            </div>
          ) : content !== null ? (
            <div className="sub-code-viewer">
              <div className="sub-code-gutter" aria-hidden="true">
                {lines.map((_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <pre className="sub-code-pre">{highlighted}</pre>
            </div>
          ) : (
            <div className="sub-preview-fallback">
              <span className="portal-resource-empty-icon">
                <IconFileText size={18} />
              </span>
              <strong>Inline preview isn&apos;t available for {ext || 'this'} files</strong>
              <p>
                Download the file to open it in Microsoft Word, Excel, or your local editor.
              </p>
              {submission.download_url && (
                <a
                  className="portal-primary"
                  href={submission.download_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  <IconDownload size={14} /> Download {submission.file_name}
                </a>
              )}
            </div>
          )}

          {isAdmin && onSaveReview && (
            <form className="sub-preview-review" onSubmit={handleReviewSubmit}>
              <div className="sub-preview-review-head">
                <strong>Mentor review</strong>
                {reviewMsg && <span className="portal-inline-note" style={{ margin: 0, padding: '3px 9px' }}>{reviewMsg}</span>}
              </div>
              <div className="sub-review-box">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as SubmissionRecord['status'])}
                  aria-label="Review status"
                >
                  <option value="submitted">Submitted</option>
                  <option value="in_review">In review</option>
                  <option value="needs_revision">Needs revision</option>
                  <option value="reviewed">Reviewed</option>
                </select>
                <input
                  type="text"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Write mentor feedback for the learner…"
                />
                <button
                  type="submit"
                  className="portal-primary portal-btn-sm"
                  disabled={savingReview}
                >
                  {savingReview ? 'Saving…' : 'Save review'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
