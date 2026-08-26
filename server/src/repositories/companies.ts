import { execute, nowIso, queryOne, type Db } from "../db/client";
import { randomId } from "../lib/crypto";
import { normalizeCompanyName } from "../domain/normalize";

export async function upsertCompany(db: Db, name: string): Promise<string> {
  const normalized = normalizeCompanyName(name);
  const existing = await queryOne<{ id: string }>(
    db,
    "SELECT id FROM companies WHERE normalized_name = ?",
    [normalized],
  );
  if (existing) return existing.id;

  const id = randomId();
  await execute(
    db,
    `INSERT INTO companies (id, name, normalized_name, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (normalized_name) DO NOTHING`,
    [id, name, normalized, nowIso()],
  );

  const row = await queryOne<{ id: string }>(
    db,
    "SELECT id FROM companies WHERE normalized_name = ?",
    [normalized],
  );
  return row?.id ?? id;
}

