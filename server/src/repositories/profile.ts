import { queryAll, type Db } from "../db/client";
import { randomId } from "../lib/crypto";

export interface ExperienceRow {
  id: string;
  organisation: string;
  title: string;
  location: string | null;
  started_on: string | null;
  ended_on: string | null;
  is_current: number;
  summary: string | null;
  source: string;
}

export interface EducationRow {
  id: string;
  institution: string;
  qualification: string | null;
  field_of_study: string | null;
  started_on: string | null;
  ended_on: string | null;
  source: string;
}

export interface ExperienceInput {
  organisation: string;
  title: string;
  location?: string | null;
  startedOn?: string | null;
  endedOn?: string | null;
  isCurrent?: boolean;
  summary?: string | null;
}

export interface EducationInput {
  institution: string;
  qualification?: string | null;
  fieldOfStudy?: string | null;
  startedOn?: string | null;
  endedOn?: string | null;
}

export async function listExperiences(db: Db, userId: string): Promise<ExperienceRow[]> {
  return queryAll<ExperienceRow>(
    db,
    "SELECT * FROM user_experiences WHERE user_id = ? ORDER BY sort_order, started_on DESC",
    [userId],
  );
}

export async function listEducations(db: Db, userId: string): Promise<EducationRow[]> {
  return queryAll<EducationRow>(
    db,
    "SELECT * FROM user_educations WHERE user_id = ? ORDER BY sort_order, started_on DESC",
    [userId],
  );
}

export async function replaceExperiences(
  db: Db,
  userId: string,
  items: ExperienceInput[],
  source: "parsed" | "user",
): Promise<void> {
  const statements: Array<{ sql: string; args: Array<string | number | null> }> = [
    { sql: "DELETE FROM user_experiences WHERE user_id = ?", args: [userId] },
  ];

  items.forEach((item, index) => {
    statements.push({
      sql: `INSERT INTO user_experiences
              (id, user_id, organisation, title, location, started_on, ended_on,
               is_current, summary, source, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        randomId(),
        userId,
        item.organisation,
        item.title,
        item.location ?? null,
        item.startedOn ?? null,
        item.endedOn ?? null,
        item.isCurrent ? 1 : 0,
        item.summary ?? null,
        source,
        index,
      ],
    });
  });

  await db.batch(statements, "write");
}

export async function replaceEducations(
  db: Db,
  userId: string,
  items: EducationInput[],
  source: "parsed" | "user",
): Promise<void> {
  const statements: Array<{ sql: string; args: Array<string | number | null> }> = [
    { sql: "DELETE FROM user_educations WHERE user_id = ?", args: [userId] },
  ];

  items.forEach((item, index) => {
    statements.push({
      sql: `INSERT INTO user_educations
              (id, user_id, institution, qualification, field_of_study,
               started_on, ended_on, source, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        randomId(),
        userId,
        item.institution,
        item.qualification ?? null,
        item.fieldOfStudy ?? null,
        item.startedOn ?? null,
        item.endedOn ?? null,
        source,
        index,
      ],
    });
  });

  await db.batch(statements, "write");
}
