import { execute, nowIso, parseJsonColumn, queryAll, queryOne, type Db } from "../db/client";
import { randomId } from "../lib/crypto";

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string | null;
  headline: string | null;
  phone: string | null;
  location: string | null;
  total_experience_months: number;
  links: string;
  preferred_roles: string;
  preferred_locations: string;
  minimum_salary: number | null;
  profile_status: string;
  profile_confirmed_at: string | null;
  auto_prepare_enabled: number;
  auto_prepare_threshold: number;
  created_at: string;
}

export interface Link {
  label: string;
  url: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string | null;
  headline: string | null;
  phone: string | null;
  location: string | null;
  totalExperienceMonths: number;
  links: Link[];
  preferredRoles: string[];
  preferredLocations: string[];
  minimumSalary: number | null;
  profileStatus: string;
  profileConfirmedAt: string | null;
  autoPrepareEnabled: boolean;
  autoPrepareThreshold: number;
  createdAt: string;
}

export function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    headline: row.headline,
    phone: row.phone,
    location: row.location,
    totalExperienceMonths: row.total_experience_months,
    links: parseJsonColumn<Link[]>(row.links, []),
    preferredRoles: parseJsonColumn<string[]>(row.preferred_roles, []),
    preferredLocations: parseJsonColumn<string[]>(row.preferred_locations, []),
    minimumSalary: row.minimum_salary,
    profileStatus: row.profile_status,
    profileConfirmedAt: row.profile_confirmed_at,
    autoPrepareEnabled: row.auto_prepare_enabled === 1,
    autoPrepareThreshold: row.auto_prepare_threshold,
    createdAt: row.created_at,
  };
}

export async function findByEmail(db: Db, email: string): Promise<UserRow | null> {
  return queryOne<UserRow>(db, "SELECT * FROM users WHERE email = ?", [email]);
}

export async function findById(db: Db, id: string): Promise<User | null> {
  const row = await queryOne<UserRow>(db, "SELECT * FROM users WHERE id = ?", [id]);
  return row ? toUser(row) : null;
}

export async function createUser(
  db: Db,
  email: string,
  passwordHash: string,
): Promise<string> {
  const id = randomId();
  const now = nowIso();
  await execute(
    db,
    `INSERT INTO users (id, email, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
    [id, email, passwordHash, now, now],
  );
  return id;
}

export async function setProfileStatus(db: Db, userId: string, status: string): Promise<void> {
  await execute(db, "UPDATE users SET profile_status = ?, updated_at = ? WHERE id = ?", [
    status,
    nowIso(),
    userId,
  ]);
}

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
