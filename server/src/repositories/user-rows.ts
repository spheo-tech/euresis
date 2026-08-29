import { parseJsonColumn } from "@/db/client";
import type { Link, ProfileStage, User, UserCredentials } from "@/types/user";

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
    profileStatus: row.profile_status as ProfileStage,
    profileConfirmedAt: row.profile_confirmed_at,
    autoPrepareEnabled: row.auto_prepare_enabled === 1,
    autoPrepareThreshold: row.auto_prepare_threshold,
    createdAt: row.created_at,
  };
}

export function toCredentials(row: UserRow): UserCredentials {
  return {
    id: row.id,
    passwordHash: row.password_hash,
    profileStatus: row.profile_status as ProfileStage,
  };
}
