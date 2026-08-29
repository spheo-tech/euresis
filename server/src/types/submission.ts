import type { ApplicationAnswer } from "@/types/application";

export interface SubmissionRequest {
  applicationId: string;
  jobTitle: string;
  companyName: string;
  applyUrl: string;
  answers: ApplicationAnswer[];
}

export interface SubmissionResult {
  outcome: "submitted" | "handoff";
  handoffUrl?: string;
  detail: Record<string, unknown>;
}

export interface Submitter {
  readonly kind: "handoff" | "api";
  submit(request: SubmissionRequest): Promise<SubmissionResult>;
}

export interface EligibilityInput {
  profileStatus: string;
  hasResume: boolean;
  score: number | null;
  threshold: number;
  jobIsOpen: boolean;
  alreadyApplied: boolean;
}

export type EligibilityResult = { eligible: true } | { eligible: false; reason: string };
