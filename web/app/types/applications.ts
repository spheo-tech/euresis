export type ApplicationStatus = "preparing" | "ready" | "submitted" | "failed" | "skipped";

export interface ApplicationAnswer {
  questionId: string;
  question: string;
  answer: string;
  source: "profile" | "ai" | "user";
  required: boolean;
}

export interface ApplicationRequirement {
  id: string;
  label: string;
  type: "short_text" | "long_text" | "boolean" | "choice" | "file";
  required: boolean;
}

export interface Application {
  id: string;
  userId: string;
  jobId: string;
  status: ApplicationStatus;
  submitter: string;
  resumeId: string | null;
  answers: ApplicationAnswer[];
  requirements: ApplicationRequirement[];
  ineligibleReason: string | null;
  preparedAt: string | null;
  submittedAt: string | null;
}

export interface ApplicationDetailResponse {
  application: Application;
  job: { id: string; title: string; companyName: string; location: string | null; applyUrl: string } | null;
  events: Array<{ kind: string; created_at: string }>;
}

export interface ApplicationListItem {
  id: string;
  jobId: string;
  title: string;
  companyName: string;
  status: ApplicationStatus;
  score: number | null;
  applyUrl: string;
  preparedAt: string | null;
  submittedAt: string | null;
  ineligibleReason: string | null;
}

export interface SubmitResponse {
  outcome: "submitted" | "handoff";
  handoffUrl: string;
  answers: ApplicationAnswer[];
}

export type AnswerInput = Pick<ApplicationAnswer, "questionId" | "answer">;

export interface SaveAnswersVariables {
  id: string;
  answers: AnswerInput[];
}

export interface SaveAnswersResponse {
  answers: ApplicationAnswer[];
}

export interface ApplicationListResponse {
  applications: ApplicationListItem[];
}

export interface PrepareApplicationResponse {
  application: Application;
}
