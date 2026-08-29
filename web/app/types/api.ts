import type { ApplicationStatus } from "~/types/applications";

export interface Link {
  label: string;
  url: string;
}

export interface Experience {
  id: string;
  organisation: string;
  title: string;
  location: string | null;
  startedOn: string | null;
  endedOn: string | null;
  isCurrent: boolean;
  summary: string | null;
  source: "parsed" | "user";
}

export interface Education {
  id: string;
  institution: string;
  qualification: string | null;
  fieldOfStudy: string | null;
  startedOn: string | null;
  endedOn: string | null;
  source: "parsed" | "user";
}

export interface Profile {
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
  profileStatus: ProfileStage;
  profileConfirmedAt: string | null;
  autoPrepareEnabled: boolean;
  autoPrepareThreshold: number;
  skills: string[];
  experiences: Experience[];
  educations: Education[];
}

export type ProfileStage =
  | "pending"
  | "extracting"
  | "structuring"
  | "ready"
  | "confirmed"
  | "failed";

export interface ParseStatus {
  stage: ProfileStage;
  message: string;
  terminal: boolean;
  error: string | null;
}

export interface ProfileResponse {
  profile: Profile;
  resume: { id: string; filename: string; parseStatus: string } | null;
}

export interface JobListItem {
  id: string;
  title: string;
  companyName: string;
  location: string | null;
  isRemote: boolean;
  employmentType: string | null;
  seniority: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  postedAt: string | null;
  score: number;
  label: string;
  reasons: string[];
  appliedStatus: string | null;
}

export interface JobDetail extends Omit<JobListItem, "score" | "label" | "reasons" | "appliedStatus"> {
  minExperienceMonths: number | null;
  description: string | null;
  applyUrl: string;
  isOpen: boolean;
  skills: string[];
}

export interface JobDetailResponse {
  job: JobDetail;
  score: { score: number; reasons: string[]; label: string } | null;
  application: { id: string; status: ApplicationStatus; submittedAt: string | null } | null;
}

export type * from "~/types/applications";
