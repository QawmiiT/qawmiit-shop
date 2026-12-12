import mysql, { type Pool, type PoolConnection, type RowDataPacket, type ResultSetHeader, type TypeCastField } from "mysql2/promise";

/**
 * MariaDB/MySQL access. Queries are written with Postgres-style `$1` placeholders
 * (a number may repeat); they are rewritten to `?` here. Array params expand to lists
 * for `IN ($1)`; an empty array becomes NULL so `IN (NULL)` matches nothing.
 * Columns holding JSON (see JSON_COLUMNS) come back parsed; TINYINT(1) comes back boolean.
 */

/** Column names (or aliases) whose values are stored as JSON text. */
const JSON_COLUMNS = new Set(["images", "tags", "permissions", "product_ids", "fraud", "cart", "config", "blocks", "json", "variants", "items", "logs", "report", "order", "offers", "extra_categories"]);

export type Row = Record<string, unknown>;
type Params = unknown[];

function typeCast(field: TypeCastField, next: () => unknown) {
  if (field.type === "TINY" && field.length === 1) {
    const v = field.string();
    return v === null ? null : v === "1";
  }
  if (field.type === "NEWDECIMAL" || field.type === "DECIMAL") {
    const v = field.string();
    return v === null ? null : Number(v);
  }
  if (JSON_COLUMNS.has(field.name)) {
    const v = field.string();
    if (v === null) return null;
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  }
  return next();
}

function makePool(): Pool {
  const url = process.env.DATABASE_URL;
  const base = {
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_POOL_MAX ?? 10),
    timezone: "Z",
    charset: "utf8mb4_unicode_ci",
    dateStrings: false,
    supportBigNumbers: true,
    bigNumberStrings: false,
    multipleStatements: true,
    typeCast,
  } as const;
  if (url) return mysql.createPool({ uri: url, ...base });
  return mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ...base,
  });
}

const globalForDb = globalThis as unknown as { dbPool?: Pool };
export const pool = globalForDb.dbPool ?? makePool();
pool.on("connection", (conn) => {
  // UTC timestamps and Postgres-like string handling (|| is concatenation).
  conn.query("SET time_zone = '+00:00', sql_mode = CONCAT(@@sql_mode, ',PIPES_AS_CONCAT,ANSI_QUOTES')");
});
if (process.env.NODE_ENV !== "production") globalForDb.dbPool = pool;

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/;

/**
 * Rewrites $n placeholders to ? and orders params to match. An array right after `IN (`
 * expands to a list; any other array or plain object is JSON-encoded (for JSON columns).
 * ISO-8601 UTC strings become Dates so DATETIME columns get UTC values.
 */
export function prepare(text: string, params: Params): [string, Params] {
  const out: Params = [];
  const sql = text.replace(/\$(\d+)/g, (_, n: string, offset: number) => {
    let v = params[Number(n) - 1];
    if (v === undefined) v = null;
    if (Array.isArray(v)) {
      const inList = /\bIN\s*\(\s*$/i.test(text.slice(Math.max(0, offset - 12), offset));
      v = inList ? (v.length ? v : null) : JSON.stringify(v);
    } else if (typeof v === "string" && ISO_UTC.test(v)) {
      v = new Date(v);
    } else if (v !== null && typeof v === "object" && !(v instanceof Date) && !Buffer.isBuffer(v)) {
      v = JSON.stringify(v);
    }
    out.push(v);
    return "?";
  });
  return [sql, out];
}

export type QueryResult<T> = { rows: T[]; rowCount: number; insertId: number };

async function run<T>(conn: Pool | PoolConnection, text: string, params: Params = []): Promise<QueryResult<T>> {
  const [sql, values] = prepare(text, params);
  const [res] = values.length
    ? await conn.query<RowDataPacket[] | ResultSetHeader>(sql, values)
    : await conn.query<RowDataPacket[] | ResultSetHeader>(sql);
  if (Array.isArray(res)) return { rows: res as unknown as T[], rowCount: res.length, insertId: 0 };
  return { rows: [], rowCount: res.affectedRows, insertId: res.insertId };
}

export async function q<T = Row>(text: string, params: Params = []): Promise<T[]> {
  return (await run<T>(pool, text, params)).rows;
}

export async function one<T = Row>(text: string, params: Params = []): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}

/** Runs a statement and returns affected-row count and insert id (for INSERT/UPDATE/DELETE). */
export async function exec(text: string, params: Params = []) {
  const r = await run(pool, text, params);
  return { rowCount: r.rowCount, insertId: r.insertId };
}

export type Tx = { query<T = Row>(text: string, params?: Params): Promise<QueryResult<T>> };

export async function tx<T>(fn: (c: Tx) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  const c: Tx = { query: (text, params) => run(conn, text, params) };
  try {
    await conn.beginTransaction();
    const out = await fn(c);
    await conn.commit();
    return out;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

/** JSON-encodes a value for a JSON column. */
export const json = (v: unknown) => JSON.stringify(v ?? null);
