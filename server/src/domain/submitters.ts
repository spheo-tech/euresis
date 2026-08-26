import type { ApplicationAnswer } from "../lib/validation";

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

export const handoffSubmitter: Submitter = {
  kind: "handoff",

  async submit(request: SubmissionRequest): Promise<SubmissionResult> {
    return {
      outcome: "handoff",
      handoffUrl: request.applyUrl,
      detail: {
        answersPrepared: request.answers.length,
        handedOffAt: new Date().toISOString(),
      },
    };
  },
};

export function getSubmitter(kind: string): Submitter {
  if (kind === "api") {
    throw new Error(
      "API submission requires employer-issued credentials, which this platform does not hold",
    );
  }
  return handoffSubmitter;
}
