import type { Job } from "@/types/job";
import type { User } from "@/types/user";

export type ScoringProfile = Pick<
  User,
  | "totalExperienceMonths"
  | "preferredRoles"
  | "preferredLocations"
  | "minimumSalary"
  | "location"
> & { skills: string[] };

export type ScoringJob = Pick<
  Job,
  | "title"
  | "normalizedTitle"
  | "location"
  | "normalizedLocation"
  | "isRemote"
  | "employmentType"
  | "seniority"
  | "minExperienceMonths"
  | "salaryMin"
  | "salaryMax"
> & { skills: string[] };

export interface ScoreComponent {
  weight: number;
  earned: number;
  reason: string | null;
  miss: string | null;
}

export interface ScoreBreakdown {
  skills: ScoreComponent;
  experience: ScoreComponent;
  location: ScoreComponent;
  salary: ScoreComponent;
  role: ScoreComponent;
  seniority: ScoreComponent;
}

export interface ScoreResult {
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
  misses: string[];
  matchedSkills: string[];
  missingSkills: string[];
}
