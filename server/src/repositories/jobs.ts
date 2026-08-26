import { execute, nowIso, parseJsonColumn, queryAll, queryOne, type Db } from "../db/client";
import { randomId } from "../lib/crypto";
import { normalizeCompanyName } from "../domain/normalize";

export interface JobRow {
  id: string;
  company_id: string;
  company_name: string;
  title: string;
  normalized_title: string;
  location: string | null;
  normalized_location: string | null;
  is_remote: number;
  employment_type: string | null;
  seniority: string | null;
  min_experience_months: number | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  description: string | null;
  apply_url: string;
  embedding: string | null;
  posted_at: string | null;
  is_open: number;
}

export interface NormalizedJob {
  externalId: string;
  companyName: string;
  title: string;
  normalizedTitle: string;
  location: string | null;
  normalizedLocation: string;
  isRemote: boolean;
  employmentType: string;
  seniority: string | null;
  minExperienceMonths: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  description: string;
  applyUrl: string;
  postedAt: string | null;
  skills: string[];
}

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

export async function findByDedupKey(db: Db, dedupKey: string): Promise<{ id: string } | null> {
  return queryOne<{ id: string }>(db, "SELECT id FROM jobs WHERE dedup_key = ?", [dedupKey]);
}

export async function findBySourceExternalId(
  db: Db,
  sourceId: string,
  externalId: string,
): Promise<{ job_id: string } | null> {
  return queryOne<{ job_id: string }>(
    db,
    "SELECT job_id FROM job_source_links WHERE source_id = ? AND external_id = ?",
    [sourceId, externalId],
  );
}

export interface InsertJobInput extends NormalizedJob {
  companyId: string;
  dedupKey: string;
  embedding: number[] | null;
}

export async function insertJob(db: Db, input: InsertJobInput): Promise<string> {
  const id = randomId();
  const now = nowIso();

  await execute(
    db,
    `INSERT INTO jobs
       (id, company_id, title, normalized_title, location, normalized_location, is_remote,
        employment_type, seniority, min_experience_months, salary_min, salary_max,
        salary_currency, description, apply_url, dedup_key, embedding, posted_at,
        first_seen_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.companyId,
      input.title,
      input.normalizedTitle,
      input.location,
      input.normalizedLocation,
      input.isRemote ? 1 : 0,
      input.employmentType,
      input.seniority,
      input.minExperienceMonths,
      input.salaryMin,
      input.salaryMax,
      input.salaryCurrency,
      input.description,
      input.applyUrl,
      input.dedupKey,
      input.embedding ? JSON.stringify(input.embedding) : null,
      input.postedAt,
      now,
      now,
    ],
  );

  return id;
}

export async function touchJob(db: Db, jobId: string): Promise<void> {
  await execute(db, "UPDATE jobs SET last_seen_at = ?, is_open = 1 WHERE id = ?", [
    nowIso(),
    jobId,
  ]);
}

export async function linkSource(
  db: Db,
  jobId: string,
  sourceId: string,
  externalId: string,
  rawUrl: string,
): Promise<void> {
  const now = nowIso();
  await execute(
    db,
    `INSERT INTO job_source_links (job_id, source_id, external_id, raw_url, first_seen_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (source_id, external_id) DO UPDATE SET last_seen_at = excluded.last_seen_at`,
    [jobId, sourceId, externalId, rawUrl, now, now],
  );
}

export async function findCandidatesForNearDuplicate(
  db: Db,
  companyId: string,
  excludeJobId: string | null,
): Promise<Array<{ id: string; embedding: string | null }>> {
  return queryAll<{ id: string; embedding: string | null }>(
    db,
    `SELECT id, embedding FROM jobs
     WHERE company_id = ? AND is_open = 1 AND embedding IS NOT NULL
       AND (? IS NULL OR id != ?)
     ORDER BY last_seen_at DESC LIMIT 40`,
    [companyId, excludeJobId, excludeJobId],
  );
}

export function jobEmbedding(row: { embedding: string | null }): number[] | null {
  if (!row.embedding) return null;
  const parsed = parseJsonColumn<number[]>(row.embedding, []);
  return parsed.length > 0 ? parsed : null;
}

export async function findJob(db: Db, id: string): Promise<JobRow | null> {
  return queryOne<JobRow>(
    db,
    `SELECT j.*, c.name AS company_name FROM jobs j
     JOIN companies c ON c.id = j.company_id
     WHERE j.id = ?`,
    [id],
  );
}

export async function listOpenJobIds(db: Db, limit: number, offset = 0): Promise<string[]> {
  const rows = await queryAll<{ id: string }>(
    db,
    "SELECT id FROM jobs WHERE is_open = 1 ORDER BY first_seen_at DESC LIMIT ? OFFSET ?",
    [limit, offset],
  );
  return rows.map((row) => row.id);
}

export interface FeedFilters {
  minScore?: number;
  search?: string;
  remoteOnly?: boolean;
  limit: number;
  offset: number;
}

export interface FeedRow extends JobRow {
  score: number;
  reasons: string;
  applied_status: string | null;
}

export async function listFeed(
  db: Db,
  userId: string,
  filters: FeedFilters,
): Promise<FeedRow[]> {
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

  return queryAll<FeedRow>(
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
): Promise<{ score: number; reasons: string[] } | null> {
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
