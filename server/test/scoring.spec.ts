import { describe, expect, it } from "vitest";
import { scoreJob, scoreLabel, type ScoringJob, type ScoringProfile } from "../src/domain/scoring";

const profile: ScoringProfile = {
  skills: ["react", "node.js", "typescript", "postgresql"],
  totalExperienceMonths: 30,
  preferredRoles: ["full stack developer"],
  preferredLocations: ["hyderabad", "remote"],
  minimumSalary: 600_000,
  location: "Hyderabad",
};

const baseJob: ScoringJob = {
  title: "Full Stack Developer",
  normalizedTitle: "full stack developer",
  skills: ["react", "node.js", "typescript"],
  location: "Hyderabad",
  normalizedLocation: "hyderabad",
  isRemote: false,
  employmentType: "full_time",
  seniority: null,
  minExperienceMonths: 24,
  salaryMin: 700_000,
  salaryMax: 1_200_000,
};

describe("scoreJob", () => {
  it("scores a strong match highly", () => {
    const result = scoreJob(profile, baseJob);
    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.matchedSkills).toEqual(["react", "node.js", "typescript"]);
    expect(result.misses).toHaveLength(0);
  });

  it("is deterministic", () => {
    expect(scoreJob(profile, baseJob).score).toBe(scoreJob(profile, baseJob).score);
  });

  it("penalises a location mismatch", () => {
    const remote = scoreJob(profile, baseJob).score;
    const elsewhere = scoreJob(profile, {
      ...baseJob,
      location: "Berlin",
      normalizedLocation: "berlin",
    });
    expect(elsewhere.score).toBeLessThan(remote);
    expect(elsewhere.misses.join(" ")).toContain("Berlin");
  });

  it("penalises missing skills proportionally", () => {
    const result = scoreJob(profile, {
      ...baseJob,
      skills: ["react", "go", "rust", "kubernetes"],
    });
    expect(result.missingSkills).toEqual(["go", "rust", "kubernetes"]);
    expect(result.score).toBeLessThan(70);
  });

  it("penalises insufficient experience", () => {
    const result = scoreJob(profile, { ...baseJob, minExperienceMonths: 96 });
    expect(result.misses.join(" ")).toContain("8+ years");
    expect(result.score).toBeLessThan(90);
  });

  it("flags salary below the minimum", () => {
    const result = scoreJob(profile, { ...baseJob, salaryMin: 300_000, salaryMax: 400_000 });
    expect(result.misses).toContain("Below your minimum salary");
  });

  it("treats remote as a location match when preferred", () => {
    const result = scoreJob(profile, {
      ...baseJob,
      location: null,
      normalizedLocation: null,
      isRemote: true,
    });
    expect(result.reasons).toContain("Remote");
  });

  it("never leaves the 0-100 range", () => {
    const worst = scoreJob(
      { ...profile, skills: [], totalExperienceMonths: 0, minimumSalary: 10_000_000 },
      { ...baseJob, minExperienceMonths: 240, location: "Berlin", normalizedLocation: "berlin" },
    );
    expect(worst.score).toBeGreaterThanOrEqual(0);
    expect(worst.score).toBeLessThanOrEqual(100);
  });

  it("explains every score it gives", () => {
    const result = scoreJob(profile, baseJob);
    expect(result.reasons.length).toBeGreaterThan(0);
  });
});

describe("scoreLabel", () => {
  it("labels bands", () => {
    expect(scoreLabel(95)).toBe("Excellent match");
    expect(scoreLabel(80)).toBe("Strong match");
    expect(scoreLabel(65)).toBe("Good match");
    expect(scoreLabel(45)).toBe("Partial match");
    expect(scoreLabel(10)).toBe("Weak match");
  });
});
