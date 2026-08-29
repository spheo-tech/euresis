import type { ApplicationStatus } from "~/types/applications";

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

export interface JobDetail
  extends Omit<JobListItem, "score" | "label" | "reasons" | "appliedStatus"> {
  minExperienceMonths: number | null;
  description: string | null;
  applyUrl: string;
  isOpen: boolean;
  skills: string[];
}

export type JobScore = Pick<JobListItem, "score" | "label" | "reasons">;

export interface JobDetailResponse {
  job: JobDetail;
  score: JobScore | null;
  application: { id: string; status: ApplicationStatus; submittedAt: string | null } | null;
}

export interface JobFeedResponse {
  jobs: JobListItem[];
  nextOffset: number | null;
}

export interface JobFeedFilters {
  minScore?: number;
  remote?: boolean;
  q?: string;
}
