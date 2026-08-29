import type { User } from "@/types/user";

export interface ApplicationAnswer {
  questionId: string;
  question: string;
  answer: string;
  source: "profile" | "ai" | "user";
  required: boolean;
}

export type AnswerProfile = Pick<
  User,
  | "fullName"
  | "email"
  | "phone"
  | "location"
  | "totalExperienceMonths"
  | "links"
  | "headline"
> & { skills: string[] };

export type ApplicationStatus = "preparing" | "ready" | "submitted" | "failed" | "skipped";

export interface ApplicationQuestion {
  id: string;
  label: string;
  type: "short_text" | "long_text" | "boolean" | "choice" | "file";
  required: boolean;
  choices?: string[];
}

export interface Application {
  id: string;
  userId: string;
  jobId: string;
  status: string;
  submitter: string;
  resumeId: string | null;
  answers: ApplicationAnswer[];
  requirements: ApplicationQuestion[];
  ineligibleReason: string | null;
  preparedAt: string | null;
  submittedAt: string | null;
}

export interface ApplicationListItem extends Application {
  title: string;
  companyName: string;
  applyUrl: string;
  score: number | null;
}

export interface ApplicationEvent {
  kind: string;
  createdAt: string;
}
