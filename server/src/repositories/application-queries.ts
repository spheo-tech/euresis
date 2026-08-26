import { queryAll, type Db } from "../db/client";
import type { ApplicationRow } from "./applications";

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
