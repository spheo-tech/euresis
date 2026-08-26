import { nowIso, queryAll, type Db } from "../db/client";
import { randomId } from "../lib/crypto";
import { canonicalSkill } from "../domain/skills";

export async function resolveSkillIds(db: Db, names: string[]): Promise<Map<string, string>> {
  const canonical = [...new Set(names.map(canonicalSkill).filter(Boolean))];
  if (canonical.length === 0) return new Map();

  const placeholders = canonical.map(() => "?").join(",");
  const existing = await queryAll<{ id: string; normalized: string }>(
    db,
    `SELECT id, normalized FROM skills WHERE normalized IN (${placeholders})`,
    canonical,
  );

  const map = new Map(existing.map((row) => [row.normalized, row.id]));
  const missing = canonical.filter((name) => !map.has(name));

  if (missing.length > 0) {
    const now = nowIso();
    await db.batch(
      missing.map((name) => {
        const id = randomId();
        map.set(name, id);
        return {
          sql: `INSERT INTO skills (id, name, normalized, created_at) VALUES (?, ?, ?, ?)
                ON CONFLICT (normalized) DO NOTHING`,
          args: [id, name, name, now],
        };
      }),
      "write",
    );

    const reread = await queryAll<{ id: string; normalized: string }>(
      db,
      `SELECT id, normalized FROM skills WHERE normalized IN (${missing.map(() => "?").join(",")})`,
      missing,
    );
    for (const row of reread) map.set(row.normalized, row.id);
  }

  return map;
}

export async function setUserSkills(
  db: Db,
  userId: string,
  skills: Array<{ name: string; source: "parsed" | "user"; confidence?: number }>,
): Promise<void> {
  const ids = await resolveSkillIds(
    db,
    skills.map((skill) => skill.name),
  );

  const statements: Array<{ sql: string; args: Array<string | number> }> = [
    { sql: "DELETE FROM user_skills WHERE user_id = ?", args: [userId] },
  ];

  const seen = new Set<string>();
  for (const skill of skills) {
    const skillId = ids.get(canonicalSkill(skill.name));
    if (!skillId || seen.has(skillId)) continue;
    seen.add(skillId);
    statements.push({
      sql: `INSERT INTO user_skills (user_id, skill_id, source, confidence)
            VALUES (?, ?, ?, ?)`,
      args: [userId, skillId, skill.source, skill.confidence ?? 1],
    });
  }

  await db.batch(statements, "write");
}

export async function listUserSkills(db: Db, userId: string): Promise<string[]> {
  const rows = await queryAll<{ normalized: string }>(
    db,
    `SELECT s.normalized FROM user_skills us
     JOIN skills s ON s.id = us.skill_id
     WHERE us.user_id = ?`,
    [userId],
  );
  return rows.map((row) => row.normalized);
}

export async function setJobSkills(db: Db, jobId: string, names: string[]): Promise<void> {
  const ids = await resolveSkillIds(db, names);
  if (ids.size === 0) return;

  const statements: Array<{ sql: string; args: string[] }> = [
    { sql: "DELETE FROM job_skills WHERE job_id = ?", args: [jobId] },
    ...[...ids.values()].map((skillId) => ({
      sql: "INSERT INTO job_skills (job_id, skill_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
      args: [jobId, skillId],
    })),
  ];

  await db.batch(statements, "write");
}

export async function listJobSkills(db: Db, jobId: string): Promise<string[]> {
  const rows = await queryAll<{ normalized: string }>(
    db,
    `SELECT s.normalized FROM job_skills js
     JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id = ?`,
    [jobId],
  );
  return rows.map((row) => row.normalized);
}
