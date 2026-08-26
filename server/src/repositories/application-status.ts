import { execute, nowIso, type Db } from "../db/client";
import { randomId } from "../lib/crypto";

export async function markIneligible(db: Db, id: string, reason: string): Promise<void> {
  await execute(
    db,
    "UPDATE applications SET status = 'skipped', ineligible_reason = ?, updated_at = ? WHERE id = ?",
    [reason, nowIso(), id],
  );
}

export async function markSubmitted(db: Db, id: string): Promise<number> {
  const now = nowIso();
  return execute(
    db,
    `UPDATE applications SET status = 'submitted', submitted_at = ?, updated_at = ?
     WHERE id = ? AND status != 'submitted'`,
    [now, now, id],
  );
}

export async function markFailed(db: Db, id: string, reason: string): Promise<void> {
  await execute(
    db,
    "UPDATE applications SET status = 'failed', ineligible_reason = ?, updated_at = ? WHERE id = ?",
    [reason, nowIso(), id],
  );
}

export async function recordEvent(
  db: Db,
  applicationId: string,
  kind: string,
  detail?: unknown,
): Promise<void> {
  await execute(
    db,
    "INSERT INTO application_events (id, application_id, kind, detail, created_at) VALUES (?, ?, ?, ?, ?)",
    [randomId(), applicationId, kind, detail ? JSON.stringify(detail) : null, nowIso()],
  );
}

