import { queryAll, type Db } from "@/db/client";
import { randomId } from "@/lib/crypto";
import {
  toEducation,
  toExperience,
  type EducationRow,
  type ExperienceRow,
} from "@/repositories/profile-rows";
import type { EducationInput, ExperienceInput } from "@/schemas/profile";
import type { Education, Experience } from "@/types/user";

export async function listExperiences(db: Db, userId: string): Promise<Experience[]> {
  const rows = await queryAll<ExperienceRow>(
    db,
    "SELECT * FROM user_experiences WHERE user_id = ? ORDER BY sort_order, started_on DESC",
    [userId],
  );
  return rows.map(toExperience);
}

export async function listEducations(db: Db, userId: string): Promise<Education[]> {
  const rows = await queryAll<EducationRow>(
    db,
    "SELECT * FROM user_educations WHERE user_id = ? ORDER BY sort_order, started_on DESC",
    [userId],
  );
  return rows.map(toEducation);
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
