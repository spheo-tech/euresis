import { execute, nowIso, type Db } from "@/db/client";
import { randomId } from "@/lib/crypto";
import type { NormalizedJob } from "@/types/job";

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

