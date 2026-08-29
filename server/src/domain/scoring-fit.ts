import { normalizeText } from "@/domain/normalize";
import type { ScoreComponent, ScoringJob, ScoringProfile } from "@/types/scoring";

export const WEIGHTS = {
  skills: 50,
  experience: 18,
  location: 14,
  salary: 8,
  role: 12,
  seniority: 6,
} as const;

const SENIORITY_MONTHS: Record<string, number> = {
  intern: 0,
  junior: 0,
  mid: 24,
  senior: 60,
  principal: 96,
  executive: 120,
};


export function scoreSkills(profile: ScoringProfile, job: ScoringJob): ScoreComponent & {
  matched: string[];
  missing: string[];
} {
  const jobSkills = job.skills;
  if (jobSkills.length === 0) {
    return {
      weight: WEIGHTS.skills,
      earned: WEIGHTS.skills * 0.5,
      reason: null,
      miss: null,
      matched: [],
      missing: [],
    };
  }

  const owned = new Set(profile.skills);
  const matched = jobSkills.filter((skill) => owned.has(skill));
  const missing = jobSkills.filter((skill) => !owned.has(skill));
  const ratio = matched.length / jobSkills.length;

  return {
    weight: WEIGHTS.skills,
    earned: Math.round(WEIGHTS.skills * ratio),
    reason: matched.length > 0 ? `${matched.length}/${jobSkills.length} skills matched` : null,
    miss: missing.length > 0 ? `Missing ${missing.slice(0, 3).join(", ")}` : null,
    matched,
    missing,
  };
}

export function scoreExperience(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
  const required = job.minExperienceMonths ?? SENIORITY_MONTHS[job.seniority ?? ""] ?? null;

  if (required === null) {
    return { weight: WEIGHTS.experience, earned: WEIGHTS.experience * 0.7, reason: null, miss: null };
  }

  const have = profile.totalExperienceMonths;

  if (have >= required) {
    const overshoot = have - required;
    const earned = overshoot > 84 ? WEIGHTS.experience * 0.75 : WEIGHTS.experience;
    return {
      weight: WEIGHTS.experience,
      earned: Math.round(earned),
      reason: `${Math.floor(have / 12)}+ years experience`,
      miss: overshoot > 84 ? "You may be over-qualified" : null,
    };
  }

  const shortfall = required - have;
  const ratio = Math.max(0, 1 - shortfall / Math.max(required, 12));
  return {
    weight: WEIGHTS.experience,
    earned: Math.round(WEIGHTS.experience * ratio),
    reason: null,
    miss: `Wants ${Math.floor(required / 12)}+ years, you have ${Math.floor(have / 12)}`,
  };
}

