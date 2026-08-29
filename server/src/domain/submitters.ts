import type {
  SubmissionRequest,
  SubmissionResult,
  Submitter,
} from "@/types/submission";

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
