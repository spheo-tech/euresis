import { execute, queryOne, type Db } from "../db/client";

export const QUOTA = {
  groqRequests: { resource: "groq.requests", limit: 900 },
  aiEmbeddings: { resource: "ai.embeddings", limit: 1500 },
} as const;

export type QuotaKey = keyof typeof QUOTA;

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function remaining(db: Db, key: QuotaKey): Promise<number> {
  const { resource, limit } = QUOTA[key];
  const row = await queryOne<{ used: number }>(
    db,
    "SELECT used FROM quota_usage WHERE resource = ? AND day = ?",
    [resource, today()],
  );
  return Math.max(0, limit - (row?.used ?? 0));
}

export async function hasBudget(db: Db, key: QuotaKey, cost = 1): Promise<boolean> {
  return (await remaining(db, key)) >= cost;
}

export async function consume(db: Db, key: QuotaKey, cost = 1): Promise<void> {
  const { resource } = QUOTA[key];
  await execute(
    db,
    `INSERT INTO quota_usage (resource, day, used) VALUES (?, ?, ?)
     ON CONFLICT (resource, day) DO UPDATE SET used = used + excluded.used`,
    [resource, today(), cost],
  );
}
