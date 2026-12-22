import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { PRACTICE_DATABASES, type PracticeDbId } from '../data/sqlStudioData';

export type ColumnSchema = {
  name: string;
  type: string;
  pk: boolean;
  notnull: boolean;
};

export type TableSchema = {
  name: string;
  rowCount: number;
  columns: ColumnSchema[];
};

export type SqlQueryResult = {
  columns: string[];
  columnTypes: string[];
  rows: (string | number | Uint8Array | null)[][];
  durationMs: number;
  statementsCount: number;
};

let sqlStaticPromise: Promise<SqlJsStatic> | null = null;

function getSqlStatic(): Promise<SqlJsStatic> {
  if (!sqlStaticPromise) {
    sqlStaticPromise = initSqlJs({ locateFile: () => wasmUrl });
  }
  return sqlStaticPromise;
}

export async function createPracticeDatabase(id: PracticeDbId): Promise<Database> {
  const SQL = await getSqlStatic();
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON;');
  db.run(PRACTICE_DATABASES[id].seedSql);
  return db;
}

function sanitizeIdentifier(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^A-Za-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return fallback;
  return /^\d/.test(cleaned) ? `t_${cleaned}` : cleaned;
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((v) => v.length > 0)) rows.push(row);
  return rows;
}

export async function createDatabaseFromFile(file: File): Promise<{
  db: Database;
  name: string;
  shortName: string;
}> {
  const SQL = await getSqlStatic();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'uploaded_db';
  const shortName = sanitizeIdentifier(baseName, 'uploaded_db').toLowerCase();

  if (ext === 'sql') {
    const sqlText = await file.text();
    if (!sqlText.trim()) {
      throw new Error('The uploaded .sql file is empty.');
    }
    const db = new SQL.Database();
    db.run('PRAGMA foreign_keys = ON;');
    db.run(sqlText);
    return { db, name: baseName, shortName };
  }

  if (ext === 'csv') {
    const csvText = await file.text();
    const rows = parseCsvRows(csvText);
    if (rows.length < 2) {
      throw new Error('CSV file must include a header row and at least one data row.');
    }
    const headers = rows[0].map((h, idx) => sanitizeIdentifier(h, `col_${idx + 1}`));
    const tableName = shortName;
    const db = new SQL.Database();
    const colDefs = headers.map((h) => `"${h}" TEXT`).join(', ');
    db.run(`CREATE TABLE "${tableName}" (${colDefs});`);

    const placeholders = headers.map(() => '?').join(', ');
    const stmt = db.prepare(`INSERT INTO "${tableName}" VALUES (${placeholders});`);
    db.run('BEGIN TRANSACTION;');
    try {
      for (let r = 1; r < rows.length; r++) {
        const vals = headers.map((_, idx) => {
          const raw = rows[r][idx] ?? '';
          if (raw === '') return null;
          if (/^-?\d+$/.test(raw)) return Number(raw);
          if (/^-?\d+\.\d+$/.test(raw)) return Number(raw);
          return raw;
        });
        stmt.run(vals);
      }
      db.run('COMMIT;');
    } catch (err) {
      db.run('ROLLBACK;');
      throw err;
    } finally {
      stmt.free();
    }
    return { db, name: baseName, shortName };
  }

  // Binary SQLite database (.db, .sqlite, .sqlite3)
  const buf = await file.arrayBuffer();
  if (buf.byteLength === 0) {
    throw new Error('The uploaded database file is empty.');
  }
  const db = new SQL.Database(new Uint8Array(buf));
  // Verify it is a valid SQLite database by reading sqlite_master
  db.exec("SELECT name FROM sqlite_master WHERE type = 'table' LIMIT 1;");
  return { db, name: baseName, shortName };
}

export function inspectSchema(db: Database): TableSchema[] {
  const res = db.exec(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name;",
  );
  if (!res.length) return [];

  return res[0].values.map((row) => {
    const tableName = String(row[0]);
    const infoRes = db.exec(`PRAGMA table_info("${tableName.replaceAll('"', '""')}");`);
    const columns: ColumnSchema[] = infoRes.length
      ? infoRes[0].values.map((col) => ({
          name: String(col[1]),
          type: String(col[2] || 'TEXT').toUpperCase(),
          notnull: Boolean(col[3]),
          pk: Boolean(col[5]),
        }))
      : [];

    const countRes = db.exec(`SELECT COUNT(*) FROM "${tableName.replaceAll('"', '""')}";`);
    const rowCount = countRes.length ? Number(countRes[0].values[0][0]) : 0;

    return { name: tableName, rowCount, columns };
  });
}

function inferDisplayType(
  values: (string | number | Uint8Array | null)[][],
  colIndex: number,
): string {
  let sawInt = false;
  let sawFloat = false;
  let sawDate = false;
  let sawText = false;

  for (let i = 0; i < Math.min(values.length, 50); i++) {
    const val = values[i][colIndex];
    if (val === null || val === undefined) continue;
    if (val instanceof Uint8Array) return 'BLOB';
    if (typeof val === 'number') {
      if (Number.isInteger(val)) sawInt = true;
      else sawFloat = true;
    } else if (typeof val === 'string') {
      if (/^\d{4}-\d{2}-\d{2}/.test(val)) sawDate = true;
      else sawText = true;
    }
  }

  if (sawText) return 'VARCHAR';
  if (sawDate && !sawInt && !sawFloat) return 'DATE';
  if (sawFloat) return 'DECIMAL';
  if (sawInt) return 'INTEGER';
  return 'NULL';
}

export function runSqlQuery(db: Database, sql: string): SqlQueryResult {
  const trimmed = sql.trim();
  if (!trimmed) {
    throw new Error('Write a SQL statement before running.');
  }

  const start = performance.now();
  const results = db.exec(trimmed);
  const durationMs = Math.max(0.1, Number((performance.now() - start).toFixed(1)));

  if (results.length === 0) {
    const modified = db.getRowsModified();
    return {
      columns: ['status', 'rows_affected'],
      columnTypes: ['VARCHAR', 'INTEGER'],
      rows: [['Statement executed successfully', modified]],
      durationMs,
      statementsCount: trimmed.split(';').filter((part) => part.trim().length > 0).length,
    };
  }

  const last = results[results.length - 1];
  const columnTypes = last.columns.map((_, idx) => inferDisplayType(last.values, idx));

  return {
    columns: last.columns,
    columnTypes,
    rows: last.values,
    durationMs,
    statementsCount: results.length,
  };
}
