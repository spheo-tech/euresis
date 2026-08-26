import { createClient, type Client, type InArgs } from "@libsql/client/web";
import type { Env } from "../lib/env";

export type Db = Client;

export function createDb(env: Env): Db {
  return createClient({
    url: env.TURSO_DATABASE_URL,
    authToken: env.TURSO_AUTH_TOKEN,
  });
}

export async function queryOne<T>(db: Db, sql: string, args: InArgs = []): Promise<T | null> {
  const result = await db.execute({ sql, args });
  const row = result.rows[0];
  return row ? (row as unknown as T) : null;
}

export async function queryAll<T>(db: Db, sql: string, args: InArgs = []): Promise<T[]> {
  const result = await db.execute({ sql, args });
  return result.rows as unknown as T[];
}

export async function execute(db: Db, sql: string, args: InArgs = []): Promise<number> {
  const result = await db.execute({ sql, args });
  return result.rowsAffected;
}

export function parseJsonColumn<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || value.length === 0) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}
