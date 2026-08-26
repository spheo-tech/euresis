import { execute, nowIso, parseJsonColumn, queryAll, type Db } from "../db/client";
import { sha256Hex } from "../lib/crypto";
import type { QueueTask } from "../lib/tasks";

const STALL_MINUTES = 30;

export async function taskId(task: QueueTask): Promise<string> {
  return sha256Hex(JSON.stringify(task));
}

export async function recordQueued(db: Db, task: QueueTask): Promise<void> {
  const id = await taskId(task);
  const now = nowIso();
  await execute(
    db,
    `INSERT INTO task_records (id, type, payload, status, created_at, updated_at)
     VALUES (?, ?, ?, 'queued', ?, ?)
     ON CONFLICT (id) DO UPDATE SET status = 'queued', updated_at = excluded.updated_at`,
    [id, task.type, JSON.stringify(task), now, now],
  );
}

export async function markRunning(db: Db, task: QueueTask): Promise<void> {
  await execute(
    db,
    "UPDATE task_records SET status = 'running', attempts = attempts + 1, updated_at = ? WHERE id = ?",
    [nowIso(), await taskId(task)],
  );
}

export async function markDone(db: Db, task: QueueTask): Promise<void> {
  await execute(db, "UPDATE task_records SET status = 'done', updated_at = ? WHERE id = ?", [
    nowIso(),
    await taskId(task),
  ]);
}

export async function markFailed(db: Db, task: QueueTask, error: string): Promise<void> {
  await execute(
    db,
    "UPDATE task_records SET status = 'failed', last_error = ?, updated_at = ? WHERE id = ?",
    [error.slice(0, 1000), nowIso(), await taskId(task)],
  );
}

export async function findStalledTasks(db: Db, limit = 20): Promise<QueueTask[]> {
  const cutoff = new Date(Date.now() - STALL_MINUTES * 60_000).toISOString();
  const rows = await queryAll<{ payload: string }>(
    db,
    `SELECT payload FROM task_records
     WHERE status IN ('queued','running') AND updated_at < ? AND attempts < 5
     ORDER BY updated_at LIMIT ?`,
    [cutoff, limit],
  );

  return rows
    .map((row) => parseJsonColumn<QueueTask | null>(row.payload, null))
    .filter((task): task is QueueTask => task !== null);
}

export async function pruneCompletedTasks(db: Db): Promise<number> {
  const cutoff = new Date(Date.now() - 7 * 86_400_000).toISOString();
  return execute(db, "DELETE FROM task_records WHERE status = 'done' AND updated_at < ?", [cutoff]);
}
