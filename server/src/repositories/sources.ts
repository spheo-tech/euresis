import { execute, nowIso, queryAll, queryOne, type Db } from "../db/client";
import { randomId } from "../lib/crypto";

export interface SourceRow {
  id: string;
  kind: "greenhouse" | "lever";
  board_token: string;
  company_id: string | null;
  label: string;
  is_enabled: number;
  interval_minutes: number;
  cursor: string | null;
  last_run_at: string | null;
  next_run_at: string | null;
  last_error: string | null;
  consecutive_failures: number;
}

export async function listDueSources(db: Db, limit: number): Promise<SourceRow[]> {
  return queryAll<SourceRow>(
    db,
    `SELECT * FROM job_sources
     WHERE is_enabled = 1 AND (next_run_at IS NULL OR next_run_at <= ?)
     ORDER BY next_run_at IS NOT NULL, next_run_at
     LIMIT ?`,
    [nowIso(), limit],
  );
}

export async function findSource(db: Db, id: string): Promise<SourceRow | null> {
  return queryOne<SourceRow>(db, "SELECT * FROM job_sources WHERE id = ?", [id]);
}

export async function addSource(
  db: Db,
  input: { kind: "greenhouse" | "lever"; boardToken: string; label: string; intervalMinutes?: number },
): Promise<string> {
  const id = randomId();
  await execute(
    db,
    `INSERT INTO job_sources (id, kind, board_token, label, interval_minutes, created_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (kind, board_token) DO NOTHING`,
    [id, input.kind, input.boardToken, input.label, input.intervalMinutes ?? 360, nowIso()],
  );
  const row = await queryOne<{ id: string }>(
    db,
    "SELECT id FROM job_sources WHERE kind = ? AND board_token = ?",
    [input.kind, input.boardToken],
  );
  return row?.id ?? id;
}

export async function markRunStarted(db: Db, id: string): Promise<void> {
  await execute(db, "UPDATE job_sources SET last_run_at = ? WHERE id = ?", [nowIso(), id]);
}

export async function scheduleNextRun(
  db: Db,
  source: SourceRow,
  cursor: string | null,
  error?: string,
): Promise<void> {
  const failures = error ? source.consecutive_failures + 1 : 0;
  const backoff = error ? Math.min(2 ** failures, 8) : 1;
  const delayMinutes = cursor ? 1 : source.interval_minutes * backoff;
  const nextRun = new Date(Date.now() + delayMinutes * 60_000).toISOString();

  await execute(
    db,
    `UPDATE job_sources
     SET cursor = ?, next_run_at = ?, last_error = ?, consecutive_failures = ?
     WHERE id = ?`,
    [cursor, nextRun, error ?? null, failures, source.id],
  );
}

export async function countSources(db: Db): Promise<number> {
  const row = await queryOne<{ count: number }>(db, "SELECT COUNT(*) AS count FROM job_sources");
  return row?.count ?? 0;
}
