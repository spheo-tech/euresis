import { execute, nowIso, queryOne, type Db } from "../db/client";
import { randomToken } from "../lib/crypto";

const SESSION_DAYS = 30;

export async function createSession(db: Db, userId: string): Promise<{ token: string; expiresAt: string }> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString();

  await execute(
    db,
    "INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    [token, userId, expiresAt, nowIso()],
  );

  return { token, expiresAt };
}

export async function findValidSession(db: Db, token: string): Promise<string | null> {
  const row = await queryOne<{ user_id: string }>(
    db,
    "SELECT user_id FROM sessions WHERE id = ? AND expires_at > ?",
    [token, nowIso()],
  );
  return row?.user_id ?? null;
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  await execute(db, "DELETE FROM sessions WHERE id = ?", [token]);
}

export async function deleteExpiredSessions(db: Db): Promise<number> {
  return execute(db, "DELETE FROM sessions WHERE expires_at <= ?", [nowIso()]);
}
