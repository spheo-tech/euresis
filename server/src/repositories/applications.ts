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

export interface ApplicationListRow extends ApplicationRow {
  title: string;
  company_name: string;
  apply_url: string;
  score: number | null;
}

export async function listApplications(
  db: Db,
  userId: string,
  status?: string,
): Promise<ApplicationListRow[]> {
  const conditions = ["a.user_id = ?"];
  const args: Array<string | number> = [userId];

  if (status) {
    conditions.push("a.status = ?");
    args.push(status);
  }

  return queryAll<ApplicationListRow>(
    db,
    `SELECT a.*, j.title, j.apply_url, c.name AS company_name, js.score
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN companies c ON c.id = j.company_id
     LEFT JOIN job_scores js ON js.job_id = a.job_id AND js.user_id = a.user_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY a.updated_at DESC
     LIMIT 100`,
    args,
  );
}

export async function listAppliedJobIds(db: Db, userId: string): Promise<string[]> {
  const rows = await queryAll<{ job_id: string }>(
    db,
    "SELECT job_id FROM applications WHERE user_id = ? AND status = 'submitted'",
    [userId],
  );
  return rows.map((row) => row.job_id);
}

export async function listEvents(
  db: Db,
  applicationId: string,
): Promise<Array<{ kind: string; created_at: string }>> {
  return queryAll<{ kind: string; created_at: string }>(
    db,
    "SELECT kind, created_at FROM application_events WHERE application_id = ? ORDER BY created_at",
    [applicationId],
  );
}
