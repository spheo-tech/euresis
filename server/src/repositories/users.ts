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
  current_salary: number | null;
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
  currentSalary: number | null;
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
    currentSalary: row.current_salary,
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
  fullName: string,
): Promise<string> {
  const id = randomId();
  const now = nowIso();
  await execute(
    db,
    `INSERT INTO users (id, email, password_hash, full_name, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, email, passwordHash, fullName, now, now],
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

export * from "./user-profile";
