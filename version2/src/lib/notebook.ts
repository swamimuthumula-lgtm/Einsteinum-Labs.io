export type PracticeResourceKind = 'ipynb' | 'py' | 'sql' | 'other';

type ResourceDescriptor = {
  title: string;
  url: string;
  type?: string;
};

type RawNotebookOutput = {
  output_type?: string;
  name?: string;
  text?: string | string[];
  data?: Record<string, string | string[]>;
  ename?: string;
  evalue?: string;
  traceback?: string[];
};

type RawNotebookCell = {
  cell_type?: string;
  source?: string | string[];
  execution_count?: number | null;
  outputs?: RawNotebookOutput[];
};

export type NotebookCellOutput = {
  kind: 'stdout' | 'stderr' | 'result' | 'image' | 'error';
  text?: string;
  mime?: string;
  data?: string;
};

export type NotebookCellItem = {
  id: string;
  type: 'code' | 'markdown';
  source: string;
  executionCount: number | null;
  outputs: NotebookCellOutput[];
  durationMs?: number;
  running?: boolean;
};

function getExtensionFromText(value?: string): string {
  if (!value) return '';
  const clean = value.split('?')[0].split('#')[0].trim().toLowerCase();
  const dotIdx = clean.lastIndexOf('.');
  return dotIdx >= 0 ? clean.slice(dotIdx) : '';
}

export function getResourceKind(file: ResourceDescriptor): PracticeResourceKind {
  const typeNorm = (file.type ?? '').trim().toLowerCase().replace(/^\./, '');
  if (typeNorm === 'ipynb') return 'ipynb';
  if (typeNorm === 'py' || typeNorm === 'python') return 'py';
  if (typeNorm === 'sql') return 'sql';

  const titleExt = getExtensionFromText(file.title);
  if (titleExt === '.ipynb') return 'ipynb';
  if (titleExt === '.py') return 'py';
  if (titleExt === '.sql') return 'sql';

  const urlExt = getExtensionFromText(file.url);
  if (urlExt === '.ipynb') return 'ipynb';
  if (urlExt === '.py') return 'py';
  if (urlExt === '.sql') return 'sql';

  return 'other';
}

const DATA_EXTENSIONS = new Set(['.csv', '.tsv', '.json', '.xlsx', '.xls', '.txt', '.parquet']);

export function extractOriginalFileName(file: ResourceDescriptor): string {
  try {
    const cleanPath = file.url.split('?')[0].split('#')[0];
    const rawSegment = decodeURIComponent(cleanPath.split('/').pop() ?? '').trim();
    const withoutTimestamp = rawSegment.replace(/^\d{10,14}-/, '');
    if (withoutTimestamp && withoutTimestamp.includes('.')) {
      return withoutTimestamp;
    }
  } catch {
    // Fall back to title + type
  }
  const typeExt = (file.type ?? '').trim().toLowerCase().replace(/^\./, '');
  const titleTrimmed = file.title.trim() || 'dataset';
  if (titleTrimmed.includes('.')) return titleTrimmed;
  return typeExt ? `${titleTrimmed}.${typeExt}` : titleTrimmed;
}

export function isDataResource(file: ResourceDescriptor): boolean {
  const typeNorm = (file.type ?? '').trim().toLowerCase().replace(/^\./, '');
  if (typeNorm && DATA_EXTENSIONS.has(`.${typeNorm}`)) return true;
  const nameExt = getExtensionFromText(extractOriginalFileName(file));
  if (nameExt && DATA_EXTENSIONS.has(nameExt)) return true;
  const urlExt = getExtensionFromText(file.url);
  return Boolean(urlExt && DATA_EXTENSIONS.has(urlExt));
}

function normalizeText(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value.join('');
  return typeof value === 'string' ? value : '';
}

export function sanitizeNotebookCodeCell(code: string): string {
  return code
    .split('\n')
    .map((line) => {
      const trimmed = line.trimStart();
      if (trimmed.startsWith('%') || trimmed.startsWith('!')) {
        return `# [notebook magic] ${line}`;
      }
      return line;
    })
    .join('\n');
}

function parseRawOutputs(rawOutputs?: RawNotebookOutput[]): NotebookCellOutput[] {
  if (!Array.isArray(rawOutputs)) return [];
  const parsed: NotebookCellOutput[] = [];

  for (const out of rawOutputs) {
    if (!out || typeof out !== 'object') continue;
    if (out.output_type === 'stream') {
      const text = normalizeText(out.text);
      if (text) {
        parsed.push({
          kind: out.name === 'stderr' ? 'stderr' : 'stdout',
          text,
        });
      }
    } else if (out.output_type === 'execute_result' || out.output_type === 'display_data') {
      const data = out.data ?? {};
      const png = normalizeText(data['image/png']);
      if (png) {
        parsed.push({
          kind: 'image',
          mime: 'image/png',
          data: png.replace(/\s+/g, ''),
        });
      }
      const plain = normalizeText(data['text/plain']);
      if (plain && !png) {
        parsed.push({ kind: 'result', text: plain });
      }
    } else if (out.output_type === 'error') {
      const msg = [out.ename, out.evalue].filter(Boolean).join(': ');
      parsed.push({
        kind: 'error',
        text: msg || 'Notebook cell error',
      });
    }
  }

  return parsed;
}

let cellSeq = 1;
export function createNotebookCellId(): string {
  return `nb-cell-${Date.now()}-${cellSeq++}`;
}

export function parseIpynbCells(rawJson: string): NotebookCellItem[] {
  let parsed: { cells?: RawNotebookCell[] };
  try {
    parsed = JSON.parse(rawJson) as { cells?: RawNotebookCell[] };
  } catch {
    throw new Error('This .ipynb file is not valid JSON.');
  }

  if (!Array.isArray(parsed.cells)) {
    throw new Error('This .ipynb file does not contain any notebook cells.');
  }

  const cells: NotebookCellItem[] = [];
  for (const raw of parsed.cells) {
    const source = normalizeText(raw.source).replace(/\r\n/g, '\n').trimEnd();
    const type: 'code' | 'markdown' = raw.cell_type === 'markdown' ? 'markdown' : 'code';
    if (raw.cell_type === 'raw' && !source.trim()) continue;
    cells.push({
      id: createNotebookCellId(),
      type,
      source,
      executionCount: type === 'code' ? (raw.execution_count ?? null) : null,
      outputs: type === 'code' ? parseRawOutputs(raw.outputs) : [],
    });
  }

  if (cells.length === 0) {
    cells.push({
      id: createNotebookCellId(),
      type: 'code',
      source: 'print("Ready to practice!")',
      executionCount: null,
      outputs: [],
    });
  }

  return cells;
}

export function serializeNotebookCells(cells: NotebookCellItem[]): string {
  const nb = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: {
        display_name: 'Python 3 (Pyodide)',
        language: 'python',
        name: 'python3',
      },
      language_info: {
        name: 'python',
        version: '3.12',
      },
    },
    cells: cells.map((cell) => {
      const lines = cell.source ? cell.source.split('\n') : [];
      const sourceLines = lines.map((line, i) => (i < lines.length - 1 ? `${line}\n` : line));
      if (cell.type === 'markdown') {
        return {
          cell_type: 'markdown',
          metadata: {},
          source: sourceLines,
        };
      }
      const outputs = cell.outputs.map((out) => {
        if (out.kind === 'stdout' || out.kind === 'stderr') {
          return {
            output_type: 'stream',
            name: out.kind,
            text: out.text ? [out.text] : [],
          };
        }
        if (out.kind === 'image' && out.data) {
          return {
            output_type: 'display_data',
            data: { 'image/png': out.data },
            metadata: {},
          };
        }
        if (out.kind === 'error') {
          return {
            output_type: 'error',
            ename: 'Error',
            evalue: out.text ?? '',
            traceback: out.text ? [out.text] : [],
          };
        }
        return {
          output_type: 'execute_result',
          execution_count: cell.executionCount ?? 1,
          data: { 'text/plain': [out.text ?? ''] },
          metadata: {},
        };
      });
      return {
        cell_type: 'code',
        execution_count: cell.executionCount,
        metadata: {},
        outputs,
        source: sourceLines,
      };
    }),
  };

  return JSON.stringify(nb, null, 2);
}

export function notebookToPythonScript(rawJson: string): string {
  const cells = parseIpynbCells(rawJson);
  const sections: string[] = [];
  let codeIndex = 1;

  for (const cell of cells) {
    if (!cell.source.trim()) continue;
    if (cell.type === 'markdown') {
      const commented = cell.source
        .split('\n')
        .map((line) => (line.trim() ? `# ${line}` : '#'))
        .join('\n');
      sections.push(commented);
    } else {
      sections.push(`# %% Cell ${codeIndex++}\n${sanitizeNotebookCodeCell(cell.source)}`);
    }
  }

  return sections.length > 0
    ? `${sections.join('\n\n')}\n`
    : '# Empty Jupyter notebook\nprint("Ready to practice!")\n';
}
