import { parseJsonColumn } from "@/db/client";
import type { ApplicationAnswer } from "@/types/application";
import type {
  Application,
  ApplicationListItem,
  ApplicationQuestion,
} from "@/types/application";

export interface ApplicationRow {
  id: string;
  user_id: string;
  job_id: string;
  status: string;
  submitter: string;
  resume_id: string | null;
  answers: string;
  requirements: string;
  ineligible_reason: string | null;
  prepared_at: string | null;
  submitted_at: string | null;
  created_at: string;
}

export interface ApplicationListRow extends ApplicationRow {
  title: string;
  company_name: string;
  apply_url: string;
  score: number | null;
}

export function toApplication(row: ApplicationRow): Application {
  return {
    id: row.id,
    userId: row.user_id,
    jobId: row.job_id,
    status: row.status,
    submitter: row.submitter,
    resumeId: row.resume_id,
    answers: parseJsonColumn<ApplicationAnswer[]>(row.answers, []),
    requirements: parseJsonColumn<ApplicationQuestion[]>(row.requirements, []),
    ineligibleReason: row.ineligible_reason,
    preparedAt: row.prepared_at,
    submittedAt: row.submitted_at,
  };
}

export function toApplicationListItem(row: ApplicationListRow): ApplicationListItem {
  return {
    ...toApplication(row),
    title: row.title,
    companyName: row.company_name,
    applyUrl: row.apply_url,
    score: row.score,
  };
}
