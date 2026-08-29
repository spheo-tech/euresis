import { normalizeText } from "@/domain/normalize";
import { WEIGHTS } from "@/domain/scoring-fit";
import type { ScoreComponent, ScoringJob, ScoringProfile } from "@/types/scoring";

const SENIORITY_MONTHS: Record<string, number> = {
  intern: 0,
  junior: 0,
  mid: 24,
  senior: 60,
  principal: 96,
  executive: 120,
};

export function scoreLocation(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
  const preferred = profile.preferredLocations.map(normalizeText).filter(Boolean);
  const wantsRemote = preferred.some((loc) => loc.includes("remote"));

  if (job.isRemote && (wantsRemote || preferred.length === 0)) {
    return { weight: WEIGHTS.location, earned: WEIGHTS.location, reason: "Remote", miss: null };
  }

  if (preferred.length === 0) {
    return { weight: WEIGHTS.location, earned: WEIGHTS.location * 0.6, reason: null, miss: null };
  }

  const jobLocation = job.normalizedLocation ?? "";
  const matched = preferred.find(
    (loc) => jobLocation.includes(loc) || (loc.length > 3 && loc.includes(jobLocation) && jobLocation.length > 3),
  );

  if (matched) {
    return {
      weight: WEIGHTS.location,
      earned: WEIGHTS.location,
      reason: job.location ?? matched,
      miss: null,
    };
  }

  if (job.isRemote) {
    return { weight: WEIGHTS.location, earned: Math.round(WEIGHTS.location * 0.8), reason: "Remote", miss: null };
  }

  return {
    weight: WEIGHTS.location,
    earned: 0,
    reason: null,
    miss: job.location ? `Located in ${job.location}` : "Location not matched",
  };
}

export function scoreSalary(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
  if (profile.minimumSalary == null) {
    return { weight: WEIGHTS.salary, earned: WEIGHTS.salary * 0.7, reason: null, miss: null };
  }

  const offered = job.salaryMax ?? job.salaryMin;
  if (offered == null) {
    return { weight: WEIGHTS.salary, earned: WEIGHTS.salary * 0.5, reason: null, miss: null };
  }

  if (offered >= profile.minimumSalary) {
    return {
      weight: WEIGHTS.salary,
      earned: WEIGHTS.salary,
      reason: "Salary above your minimum",
      miss: null,
    };
  }

  const ratio = offered / profile.minimumSalary;
  return {
    weight: WEIGHTS.salary,
    earned: ratio > 0.85 ? Math.round(WEIGHTS.salary * 0.5) : 0,
    reason: null,
    miss: "Below your minimum salary",
  };
}

export function scoreRole(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
  const roles = profile.preferredRoles.map(normalizeText).filter(Boolean);
  if (roles.length === 0) {
    return { weight: WEIGHTS.role, earned: WEIGHTS.role * 0.6, reason: null, miss: null };
  }

  const title = job.normalizedTitle;

  for (const role of roles) {
    if (title.includes(role) || role.includes(title)) {
      return { weight: WEIGHTS.role, earned: WEIGHTS.role, reason: `Matches ${role}`, miss: null };
    }
  }

  const titleWords = new Set(title.split(" ").filter((w) => w.length > 2));
  let best = 0;
  for (const role of roles) {
    const roleWords = role.split(" ").filter((w) => w.length > 2);
    if (roleWords.length === 0) continue;
    const overlap = roleWords.filter((word) => titleWords.has(word)).length / roleWords.length;
    best = Math.max(best, overlap);
  }

  return {
    weight: WEIGHTS.role,
    earned: Math.round(WEIGHTS.role * best),
    reason: best >= 0.5 ? "Role is a close match" : null,
    miss: best < 0.25 ? "Different role to your preferences" : null,
  };
}

export function scoreSeniority(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
  if (!job.seniority) {
    return { weight: WEIGHTS.seniority, earned: WEIGHTS.seniority * 0.7, reason: null, miss: null };
  }

  const expected = SENIORITY_MONTHS[job.seniority] ?? 0;
  const have = profile.totalExperienceMonths;
  const distance = Math.abs(have - expected);

  if (distance <= 18) {
    return {
      weight: WEIGHTS.seniority,
      earned: WEIGHTS.seniority,
      reason: `${job.seniority} level suits your experience`,
      miss: null,
    };
  }

  const ratio = Math.max(0, 1 - distance / 96);
  return {
    weight: WEIGHTS.seniority,
    earned: Math.round(WEIGHTS.seniority * ratio),
    reason: null,
    miss: have < expected ? `${job.seniority} role may be a stretch` : null,
  };
}

