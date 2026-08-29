import { parseJsonColumn } from "@/db/client";
import type { FeedJob, Job } from "@/types/job";

export interface JobRow {
  id: string;
  company_id: string;
  company_name: string;
  title: string;
  normalized_title: string;
  location: string | null;
  normalized_location: string | null;
  is_remote: number;
  employment_type: string | null;
  seniority: string | null;
  min_experience_months: number | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  description: string | null;
  apply_url: string;
  embedding: string | null;
  posted_at: string | null;
  is_open: number;
}

export interface FeedJobRow extends JobRow {
  score: number;
  reasons: string;
  applied_status: string | null;
}

export function toJob(row: JobRow): Job {
  return {
    id: row.id,
    companyId: row.company_id,
    companyName: row.company_name,
    title: row.title,
    normalizedTitle: row.normalized_title,
    location: row.location,
    normalizedLocation: row.normalized_location,
    isRemote: row.is_remote === 1,
    employmentType: row.employment_type,
    seniority: row.seniority,
    minExperienceMonths: row.min_experience_months,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    salaryCurrency: row.salary_currency,
    description: row.description,
    applyUrl: row.apply_url,
    postedAt: row.posted_at,
    isOpen: row.is_open === 1,
  };
}

export function toFeedJob(row: FeedJobRow): FeedJob {
  return {
    ...toJob(row),
    score: row.score,
    reasons: parseJsonColumn<string[]>(row.reasons, []),
    appliedStatus: row.applied_status,
  };
}
