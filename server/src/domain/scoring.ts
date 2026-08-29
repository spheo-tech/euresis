import { WEIGHTS, scoreExperience, scoreSkills } from "@/domain/scoring-fit";
import { scoreLocation, scoreRole, scoreSalary, scoreSeniority } from "@/domain/scoring-context";
import type { ScoreBreakdown, ScoreResult, ScoringJob, ScoringProfile } from "@/types/scoring";

export type * from "@/types/scoring";

export function scoreJob(profile: ScoringProfile, job: ScoringJob): ScoreResult {
  const skills = scoreSkills(profile, job);
  const experience = scoreExperience(profile, job);
  const location = scoreLocation(profile, job);
  const salary = scoreSalary(profile, job);
  const role = scoreRole(profile, job);
  const seniority = scoreSeniority(profile, job);

  const breakdown: ScoreBreakdown = {
    skills: { weight: skills.weight, earned: skills.earned, reason: skills.reason, miss: skills.miss },
    experience,
    location,
    salary,
    role,
    seniority,
  };

  const earned = Object.values(breakdown).reduce((sum, part) => sum + part.earned, 0);
  const total = Object.values(breakdown).reduce((sum, part) => sum + part.weight, 0);
  const score = Math.max(0, Math.min(100, Math.round((earned / total) * 100)));

  const reasons = [
    ...skills.matched.slice(0, 4),
    ...Object.values(breakdown)
      .map((part) => part.reason)
      .filter((reason): reason is string => reason !== null && !reason.includes("skills matched")),
  ];

  const misses = Object.values(breakdown)
    .map((part) => part.miss)
    .filter((miss): miss is string => miss !== null);

  return {
    score,
    breakdown,
    reasons,
    misses,
    matchedSkills: skills.matched,
    missingSkills: skills.missing,
  };
}

export function scoreLabel(score: number): string {
  if (score >= 90) return "Excellent match";
  if (score >= 75) return "Strong match";
  if (score >= 60) return "Good match";
  if (score >= 40) return "Partial match";
  return "Weak match";
}
