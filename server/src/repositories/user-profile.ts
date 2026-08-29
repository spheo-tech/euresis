import { execute, nowIso, queryAll, type Db } from "@/db/client";
import type { Link } from "@/types/user";

export interface ProfileFields {
  fullName?: string | null;
  headline?: string | null;
  phone?: string | null;
  location?: string | null;
  totalExperienceMonths?: number;
  links?: Link[];
  preferredRoles?: string[];
  preferredLocations?: string[];
  minimumSalary?: number | null;
  currentSalary?: number | null;
}

export async function updateProfile(
  db: Db,
  userId: string,
  fields: ProfileFields,
): Promise<void> {
  const sets: string[] = [];
  const args: Array<string | number | null> = [];

  const push = (column: string, value: string | number | null) => {
    sets.push(`${column} = ?`);
    args.push(value);
  };

  if (fields.fullName !== undefined) push("full_name", fields.fullName);
  if (fields.headline !== undefined) push("headline", fields.headline);
  if (fields.phone !== undefined) push("phone", fields.phone);
  if (fields.location !== undefined) push("location", fields.location);
  if (fields.totalExperienceMonths !== undefined)
    push("total_experience_months", fields.totalExperienceMonths);
  if (fields.links !== undefined) push("links", JSON.stringify(fields.links));
  if (fields.preferredRoles !== undefined)
    push("preferred_roles", JSON.stringify(fields.preferredRoles));
  if (fields.preferredLocations !== undefined)
    push("preferred_locations", JSON.stringify(fields.preferredLocations));
  if (fields.minimumSalary !== undefined) push("minimum_salary", fields.minimumSalary);
  if (fields.currentSalary !== undefined) push("current_salary", fields.currentSalary);

  if (sets.length === 0) return;

  sets.push("updated_at = ?");
  args.push(nowIso(), userId);

  await execute(db, `UPDATE users SET ${sets.join(", ")} WHERE id = ?`, args);
}

export async function confirmProfile(db: Db, userId: string): Promise<void> {
  const now = nowIso();
  await execute(
    db,
    `UPDATE users SET profile_status = 'confirmed', profile_confirmed_at = ?, updated_at = ?
     WHERE id = ?`,
    [now, now, userId],
  );
}

export async function updatePreferences(
  db: Db,
  userId: string,
  prefs: { autoPrepareEnabled?: boolean; autoPrepareThreshold?: number },
): Promise<void> {
  const sets: string[] = [];
  const args: Array<string | number> = [];

  if (prefs.autoPrepareEnabled !== undefined) {
    sets.push("auto_prepare_enabled = ?");
    args.push(prefs.autoPrepareEnabled ? 1 : 0);
  }
  if (prefs.autoPrepareThreshold !== undefined) {
    sets.push("auto_prepare_threshold = ?");
    args.push(prefs.autoPrepareThreshold);
  }
  if (sets.length === 0) return;

  sets.push("updated_at = ?");
  args.push(nowIso(), userId);

  await execute(db, `UPDATE users SET ${sets.join(", ")} WHERE id = ?`, args);
}

export async function listConfirmedUserIds(db: Db): Promise<string[]> {
  const rows = await queryAll<{ id: string }>(
    db,
    "SELECT id FROM users WHERE profile_status = 'confirmed'",
  );
  return rows.map((row) => row.id);
}
