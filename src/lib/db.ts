import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { Pool as NeonPool } from "@neondatabase/serverless";

const globalForPg = globalThis as unknown as { pgPool?: Pool };

/**
 * DB_DRIVER=neon talks to Neon over WebSockets (port 443), for shared hosting that
 * blocks outbound port 5432. Its Pool is API-compatible with pg's.
 */
function makePool(): Pool {
  const opts = { connectionString: process.env.DATABASE_URL, max: Number(process.env.DB_POOL_MAX ?? 10) };
  if (process.env.DB_DRIVER === "neon") return new NeonPool(opts) as unknown as Pool;
  return new Pool({ ...opts, ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined });
}

export const pool = globalForPg.pgPool ?? makePool();

if (process.env.NODE_ENV !== "production") globalForPg.pgPool = pool;

export async function q<T extends QueryResultRow = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const res = await pool.query<T>(text, params);
  return res.rows;
}

export async function one<T extends QueryResultRow = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const out = await fn(client);
    await client.query("COMMIT");
    return out;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
