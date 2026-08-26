import { normalizeText } from "./normalize";

export interface ScoringProfile {
  skills: string[];
  totalExperienceMonths: number;
  preferredRoles: string[];
  preferredLocations: string[];
  minimumSalary: number | null;
  location: string | null;
}

export interface ScoringJob {
  title: string;
  normalizedTitle: string;
  skills: string[];
  location: string | null;
  normalizedLocation: string | null;
  isRemote: boolean;
  employmentType: string | null;
  seniority: string | null;
  minExperienceMonths: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
}

export interface ScoreComponent {
  weight: number;
  earned: number;
  reason: string | null;
  miss: string | null;
}

export interface ScoreBreakdown {
  skills: ScoreComponent;
  experience: ScoreComponent;
  location: ScoreComponent;
  salary: ScoreComponent;
  role: ScoreComponent;
  seniority: ScoreComponent;
}

export interface ScoreResult {
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
  misses: string[];
  matchedSkills: string[];
  missingSkills: string[];
}

const WEIGHTS = {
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

function scoreSkills(profile: ScoringProfile, job: ScoringJob): ScoreComponent & {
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

function scoreExperience(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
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

function scoreLocation(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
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

function scoreSalary(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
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

function scoreRole(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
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

function scoreSeniority(profile: ScoringProfile, job: ScoringJob): ScoreComponent {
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
