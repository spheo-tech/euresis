import { execute, nowIso, parseJsonColumn, queryAll, queryOne, type Db } from "../db/client";
import { randomId } from "../lib/crypto";
import type { ApplicationAnswer } from "../lib/validation";
import type { ApplicationQuestion } from "../domain/answers";

export interface ApplicationRow {
  id: string;
  user_id: string;
  job_id: string;
  status: string;
  submitter: string;
  resume_id: string | null;
  answers: string;
  requirements: string;
  ineligible_reason: string | null;
  prepared_at: string | null;
  submitted_at: string | null;
  created_at: string;
}

export interface Application {
  id: string;
  userId: string;
  jobId: string;
  status: string;
  submitter: string;
  resumeId: string | null;
  answers: ApplicationAnswer[];
  requirements: ApplicationQuestion[];
  ineligibleReason: string | null;
  preparedAt: string | null;
  submittedAt: string | null;
}

export function toApplication(row: ApplicationRow): Application {
  return {
    id: row.id,
    userId: row.user_id,
    jobId: row.job_id,
    status: row.status,
    submitter: row.submitter,
    resumeId: row.resume_id,
    answers: parseJsonColumn<ApplicationAnswer[]>(row.answers, []),
    requirements: parseJsonColumn<ApplicationQuestion[]>(row.requirements, []),
    ineligibleReason: row.ineligible_reason,
    preparedAt: row.prepared_at,
    submittedAt: row.submitted_at,
  };
}

export async function findApplication(
  db: Db,
  userId: string,
  jobId: string,
): Promise<Application | null> {
  const row = await queryOne<ApplicationRow>(
    db,
    "SELECT * FROM applications WHERE user_id = ? AND job_id = ?",
    [userId, jobId],
  );
  return row ? toApplication(row) : null;
}

export async function findApplicationById(db: Db, id: string): Promise<Application | null> {
  const row = await queryOne<ApplicationRow>(db, "SELECT * FROM applications WHERE id = ?", [id]);
  return row ? toApplication(row) : null;
}

export async function createApplication(
  db: Db,
  input: { userId: string; jobId: string; resumeId: string | null; submitter: string },
): Promise<string> {
  const id = randomId();
  const now = nowIso();
  await execute(
    db,
    `INSERT INTO applications (id, user_id, job_id, resume_id, submitter, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id, job_id) DO NOTHING`,
    [id, input.userId, input.jobId, input.resumeId, input.submitter, now, now],
  );

  const row = await queryOne<{ id: string }>(
    db,
    "SELECT id FROM applications WHERE user_id = ? AND job_id = ?",
    [input.userId, input.jobId],
  );
  return row?.id ?? id;
}

export async function savePreparation(
  db: Db,
  id: string,
  requirements: ApplicationQuestion[],
  answers: ApplicationAnswer[],
): Promise<void> {
  const now = nowIso();
  await execute(
    db,
    `UPDATE applications
     SET status = 'ready', requirements = ?, answers = ?, prepared_at = ?, updated_at = ?
     WHERE id = ? AND status != 'submitted'`,
    [JSON.stringify(requirements), JSON.stringify(answers), now, now, id],
  );
}

export async function updateAnswers(
  db: Db,
  id: string,
  answers: ApplicationAnswer[],
): Promise<void> {
  await execute(
    db,
    "UPDATE applications SET answers = ?, updated_at = ? WHERE id = ? AND status != 'submitted'",
    [JSON.stringify(answers), nowIso(), id],
  );
}

export * from "./application-queries";
export * from "./application-status";
