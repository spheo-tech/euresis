export interface EligibilityInput {
  profileStatus: string;
  hasResume: boolean;
  score: number | null;
  threshold: number;
  jobIsOpen: boolean;
  alreadyApplied: boolean;
}

export type EligibilityResult =
  | { eligible: true }
  | { eligible: false; reason: string };

export function checkEligibility(input: EligibilityInput): EligibilityResult {
  if (input.profileStatus !== "confirmed") {
    return { eligible: false, reason: "Confirm your profile before applying" };
  }
  if (!input.hasResume) {
    return { eligible: false, reason: "No résumé on file" };
  }
  if (!input.jobIsOpen) {
    return { eligible: false, reason: "This posting is no longer open" };
  }
  if (input.alreadyApplied) {
    return { eligible: false, reason: "You have already applied to this job" };
  }
  if (input.score === null) {
    return { eligible: false, reason: "This job has not been scored yet" };
  }
  if (input.score < input.threshold) {
    return { eligible: false, reason: `Match score ${input.score} is below your threshold of ${input.threshold}` };
  }
  return { eligible: true };
}
