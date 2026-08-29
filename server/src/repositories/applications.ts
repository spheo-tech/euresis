import { execute, nowIso, parseJsonColumn, queryAll, queryOne, type Db } from "@/db/client";
import { randomId } from "@/lib/crypto";
import { toApplication, type ApplicationRow } from "@/repositories/application-rows";
import type { ApplicationAnswer } from "@/types/application";
import type { Application, ApplicationQuestion } from "@/types/application";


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

export * from "@/repositories/application-queries";
export * from "@/repositories/application-status";
