export interface Job {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  normalizedTitle: string;
  location: string | null;
  normalizedLocation: string | null;
  isRemote: boolean;
  employmentType: string | null;
  seniority: string | null;
  minExperienceMonths: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  description: string | null;
  applyUrl: string;
  postedAt: string | null;
  isOpen: boolean;
}

export interface FeedJob extends Job {
  score: number;
  reasons: string[];
  appliedStatus: string | null;
}

export interface NormalizedJob {
  externalId: string;
  companyName: string;
  title: string;
  normalizedTitle: string;
  location: string | null;
  normalizedLocation: string;
  isRemote: boolean;
  employmentType: string;
  seniority: string | null;
  minExperienceMonths: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  description: string;
  applyUrl: string;
  postedAt: string | null;
  skills: string[];
}

export interface FeedFilters {
  minScore?: number;
  search?: string;
  remoteOnly?: boolean;
  limit: number;
  offset: number;
}

export interface JobScore {
  score: number;
  reasons: string[];
}
