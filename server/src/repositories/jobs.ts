import { execute, nowIso, parseJsonColumn, queryAll, queryOne, type Db } from "../db/client";
import { randomId } from "../lib/crypto";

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

export * from "./job-queries";
export * from "./job-insert";
export * from "./companies";
