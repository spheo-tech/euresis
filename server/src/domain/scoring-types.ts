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

