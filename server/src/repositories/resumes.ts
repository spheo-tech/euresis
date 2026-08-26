import { execute, nowIso, queryOne, type Db } from "../db/client";
import { randomId } from "../lib/crypto";

export interface ResumeRow {
  id: string;
  user_id: string;
  r2_key: string;
  filename: string;
  mime_type: string;
  size_bytes: number;
  extracted_text: string | null;
  page_cursor: number;
  parse_status: string;
  parse_error: string | null;
  attempts: number;
  is_active: number;
  uploaded_at: string;
}

export interface CreateResumeInput {
  userId: string;
  r2Key: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export async function createResume(db: Db, input: CreateResumeInput): Promise<string> {
  const id = randomId();
  const now = nowIso();

  await db.batch(
    [
      {
        sql: "UPDATE resumes SET is_active = 0, updated_at = ? WHERE user_id = ?",
        args: [now, input.userId],
      },
      {
        sql: `INSERT INTO resumes
                (id, user_id, r2_key, filename, mime_type, size_bytes, uploaded_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          input.userId,
          input.r2Key,
          input.filename,
          input.mimeType,
          input.sizeBytes,
          now,
          now,
        ],
      },
    ],
    "write",
  );

  return id;
}

export async function findResume(db: Db, id: string): Promise<ResumeRow | null> {
  return queryOne<ResumeRow>(db, "SELECT * FROM resumes WHERE id = ?", [id]);
}

export async function findActiveResume(db: Db, userId: string): Promise<ResumeRow | null> {
  return queryOne<ResumeRow>(
    db,
    "SELECT * FROM resumes WHERE user_id = ? AND is_active = 1 ORDER BY uploaded_at DESC LIMIT 1",
    [userId],
  );
}

export async function setParseStatus(
  db: Db,
  id: string,
  status: string,
  error?: string | null,
): Promise<void> {
  await execute(
    db,
    "UPDATE resumes SET parse_status = ?, parse_error = ?, updated_at = ? WHERE id = ?",
    [status, error ?? null, nowIso(), id],
  );
}

export async function saveExtraction(
  db: Db,
  id: string,
  text: string,
  pageCursor: number,
  status: string,
): Promise<void> {
  await execute(
    db,
    `UPDATE resumes SET extracted_text = ?, page_cursor = ?, parse_status = ?, updated_at = ?
     WHERE id = ?`,
    [text, pageCursor, status, nowIso(), id],
  );
}

export async function incrementAttempts(db: Db, id: string): Promise<number> {
  await execute(db, "UPDATE resumes SET attempts = attempts + 1, updated_at = ? WHERE id = ?", [
    nowIso(),
    id,
  ]);
  const row = await queryOne<{ attempts: number }>(
    db,
    "SELECT attempts FROM resumes WHERE id = ?",
    [id],
  );
  return row?.attempts ?? 0;
}

export async function deleteResumesForUser(db: Db, userId: string): Promise<string[]> {
  const rows = await db.execute({
    sql: "SELECT r2_key FROM resumes WHERE user_id = ?",
    args: [userId],
  });
  return rows.rows.map((row) => String(row.r2_key));
}
