export type PyodideInterface = {
  runPythonAsync: (code: string) => Promise<unknown>;
  loadPackage: (names: string | string[]) => Promise<void>;
  FS: {
    writeFile: (path: string, data: Uint8Array | string) => void;
    mkdirTree?: (path: string) => void;
    symlink?: (oldpath: string, newpath: string) => void;
  };
  globals: {
    get: (name: string) => unknown;
    set: (name: string, value: unknown) => void;
  };
};

export function mountFileInPyodide(
  pyodide: PyodideInterface,
  fileName: string,
  data: Uint8Array,
): void {
  const cleanName = fileName.split(/[\\/]/).pop()?.trim();
  if (!cleanName) return;
  pyodide.FS.writeFile(cleanName, data);
  try {
    pyodide.FS.mkdirTree?.('data');
    if (typeof pyodide.FS.symlink === 'function') {
      pyodide.FS.symlink(`/home/pyodide/${cleanName}`, `data/${cleanName}`);
    } else if (data.byteLength <= 25 * 1024 * 1024) {
      pyodide.FS.writeFile(`data/${cleanName}`, data);
    }
  } catch {
    // Optional data/ alias
  }
}

declare global {
  interface Window {
    loadPyodide?: (config: { indexURL: string }) => Promise<PyodideInterface>;
  }
}

const PYODIDE_VERSION = '0.27.5';
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const PYODIDE_SCRIPT_URL = `${PYODIDE_INDEX_URL}pyodide.js`;

let pyodidePromise: Promise<PyodideInterface> | null = null;

function loadPyodideScript(): Promise<void> {
  if (typeof window.loadPyodide === 'function') {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${PYODIDE_SCRIPT_URL}"]`,
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Python WebAssembly runtime.')),
        { once: true },
      );
      return;
    }

    const script = document.createElement('script');
    script.src = PYODIDE_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Failed to load Python WebAssembly runtime from CDN.'));
    document.head.appendChild(script);
  });
}

export async function getPyodideRuntime(): Promise<PyodideInterface> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      await loadPyodideScript();
      if (typeof window.loadPyodide !== 'function') {
        throw new Error('Pyodide loader did not register.');
      }
      return await window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
    })().catch((err) => {
      pyodidePromise = null;
      throw err;
    });
  }
  return pyodidePromise;
}

export type PythonRunResult = {
  stdout: string;
  stderr: string;
  resultText: string | null;
  images?: string[];
  durationMs: number;
};

const OPTIONAL_PACKAGES = ['numpy', 'pandas', 'scipy', 'matplotlib', 'openpyxl'] as const;

export async function runPythonCode(
  pyodide: PyodideInterface,
  code: string,
): Promise<PythonRunResult> {
  const trimmed = code.trim();
  if (!trimmed) {
    throw new Error('Write a Python statement before running.');
  }

  const needed = OPTIONAL_PACKAGES.filter((pkg) => {
    if (pkg === 'openpyxl' && /\.read_excel\s*\(/.test(code)) return true;
    return new RegExp(`(^|\\n)\\s*(import|from)\\s+${pkg}\\b`).test(code);
  });
  if (needed.length > 0) {
    await pyodide.loadPackage(needed);
  }

  const start = performance.now();
  pyodide.globals.set('__user_code__', code);

  await pyodide.runPythonAsync(`
import sys, io, traceback, ast, base64

_stdout_buf = io.StringIO()
_stderr_buf = io.StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _stdout_buf, _stderr_buf
_last_repr = None
_exec_error = None
_captured_images = []

try:
    _ns = globals()
    _tree = ast.parse(__user_code__, mode="exec")
    if _tree.body and isinstance(_tree.body[-1], ast.Expr):
        _last_expr = ast.Expression(_tree.body.pop().value)
        exec(compile(_tree, "<studio>", "exec"), _ns)
        _val = eval(compile(_last_expr, "<studio>", "eval"), _ns)
        if _val is not None:
            _last_repr = repr(_val)
    else:
        exec(compile(_tree, "<studio>", "exec"), _ns)
    if "matplotlib.pyplot" in sys.modules:
        _plt = sys.modules["matplotlib.pyplot"]
        for _fig_num in list(_plt.get_fignums()):
            _fig = _plt.figure(_fig_num)
            _img_buf = io.BytesIO()
            _fig.savefig(_img_buf, format="png", bbox_inches="tight", dpi=130)
            _img_buf.seek(0)
            _captured_images.append(base64.b64encode(_img_buf.read()).decode("ascii"))
        if _plt.get_fignums():
            _plt.close("all")
except Exception:
    _exec_error = traceback.format_exc()
finally:
    sys.stdout, sys.stderr = _old_out, _old_err

__py_stdout__ = _stdout_buf.getvalue()
__py_stderr__ = _stderr_buf.getvalue()
__py_last__ = _last_repr
__py_err__ = _exec_error
__py_images__ = list(_captured_images)
`);

  const durationMs = Math.max(0.1, Number((performance.now() - start).toFixed(1)));
  const stdout = String(pyodide.globals.get('__py_stdout__') ?? '');
  const stderr = String(pyodide.globals.get('__py_stderr__') ?? '');
  const lastVal = pyodide.globals.get('__py_last__');
  const execErr = pyodide.globals.get('__py_err__');
  const rawImages = pyodide.globals.get('__py_images__') as { toJs?: () => unknown } | null;
  const images =
    rawImages && typeof rawImages.toJs === 'function'
      ? (rawImages.toJs() as string[])
      : [];

  if (execErr) {
    const errText = String(execErr).trim();
    throw new Error(stderr ? `${stderr.trim()}\n${errText}` : errText);
  }

  return {
    stdout,
    stderr,
    resultText: lastVal !== null && lastVal !== undefined ? String(lastVal) : null,
    images: images.length > 0 ? images : undefined,
    durationMs,
  };
}
