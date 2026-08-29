import { execute, nowIso, parseJsonColumn, queryAll, queryOne, type Db } from "@/db/client";
import { randomId } from "@/lib/crypto";
import { toCredentials, toUser, type UserRow } from "@/repositories/user-rows";
import type { User, UserCredentials } from "@/types/user";

export async function findByEmail(db: Db, email: string): Promise<UserCredentials | null> {
  const row = await queryOne<UserRow>(db, "SELECT * FROM users WHERE email = ?", [email]);
  return row ? toCredentials(row) : null;
}

export async function findById(db: Db, id: string): Promise<User | null> {
  const row = await queryOne<UserRow>(db, "SELECT * FROM users WHERE id = ?", [id]);
  return row ? toUser(row) : null;
}

export async function createUser(
  db: Db,
  email: string,
  passwordHash: string,
  fullName: string,
): Promise<string> {
  const id = randomId();
  const now = nowIso();
  await execute(
    db,
    `INSERT INTO users (id, email, password_hash, full_name, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, email, passwordHash, fullName, now, now],
  );
  return id;
}

export async function setProfileStatus(db: Db, userId: string, status: string): Promise<void> {
  await execute(db, "UPDATE users SET profile_status = ?, updated_at = ? WHERE id = ?", [
    status,
    nowIso(),
    userId,
  ]);
}

export * from "@/repositories/user-profile";
