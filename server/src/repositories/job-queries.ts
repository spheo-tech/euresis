import { execute, nowIso, parseJsonColumn, queryAll, queryOne, type Db } from "@/db/client";
import { toFeedJob, toJob, type FeedJobRow, type JobRow } from "@/repositories/job-rows";
import type { FeedFilters, FeedJob, Job, JobScore } from "@/types/job";

export async function findJob(db: Db, id: string): Promise<Job | null> {
  const row = await queryOne<JobRow>(
    db,
    `SELECT j.*, c.name AS company_name FROM jobs j
     JOIN companies c ON c.id = j.company_id
     WHERE j.id = ?`,
    [id],
  );
  return row ? toJob(row) : null;
}

export async function listOpenJobIds(db: Db, limit: number, offset = 0): Promise<string[]> {
  const rows = await queryAll<{ id: string }>(
    db,
    "SELECT id FROM jobs WHERE is_open = 1 ORDER BY first_seen_at DESC LIMIT ? OFFSET ?",
    [limit, offset],
  );
  return rows.map((row) => row.id);
}

export async function listFeed(
  db: Db,
  userId: string,
  filters: FeedFilters,
): Promise<FeedJob[]> {
  const conditions: string[] = ["js.user_id = ?", "j.is_open = 1"];
  const args: Array<string | number> = [userId];

  if (filters.minScore !== undefined) {
    conditions.push("js.score >= ?");
    args.push(filters.minScore);
  }
  if (filters.remoteOnly) {
    conditions.push("j.is_remote = 1");
  }
  if (filters.search) {
    conditions.push("(j.title LIKE ? OR c.name LIKE ?)");
    args.push(`%${filters.search}%`, `%${filters.search}%`);
  }

  args.push(filters.limit, filters.offset);

  const rows = await queryAll<FeedJobRow>(
    db,
    `SELECT j.*, c.name AS company_name, js.score, js.reasons, a.status AS applied_status
     FROM job_scores js
     JOIN jobs j ON j.id = js.job_id
     JOIN companies c ON c.id = j.company_id
     LEFT JOIN applications a ON a.job_id = j.id AND a.user_id = js.user_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY js.score DESC, j.posted_at DESC
     LIMIT ? OFFSET ?`,
    args,
  );
  return rows.map(toFeedJob);
}

export async function saveScore(
  db: Db,
  userId: string,
  jobId: string,
  score: number,
  breakdown: unknown,
  reasons: string[],
): Promise<void> {
  await execute(
    db,
    `INSERT INTO job_scores (user_id, job_id, score, breakdown, reasons, scored_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, job_id) DO UPDATE SET
       score = excluded.score, breakdown = excluded.breakdown,
       reasons = excluded.reasons, scored_at = excluded.scored_at`,
    [userId, jobId, score, JSON.stringify(breakdown), JSON.stringify(reasons), nowIso()],
  );
}

export async function getScore(
  db: Db,
  userId: string,
  jobId: string,
): Promise<JobScore | null> {
  const row = await queryOne<{ score: number; reasons: string }>(
    db,
    "SELECT score, reasons FROM job_scores WHERE user_id = ? AND job_id = ?",
    [userId, jobId],
  );
  return row ? { score: row.score, reasons: parseJsonColumn<string[]>(row.reasons, []) } : null;
}

export async function closeStaleJobs(db: Db, sourceId: string, seenBefore: string): Promise<number> {
  return execute(
    db,
    `UPDATE jobs SET is_open = 0
     WHERE is_open = 1 AND id IN (
       SELECT job_id FROM job_source_links WHERE source_id = ? AND last_seen_at < ?
     )`,
    [sourceId, seenBefore],
  );
}
