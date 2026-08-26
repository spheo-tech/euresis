import { describe, expect, it } from "vitest";
import { checkEligibility, type EligibilityInput } from "../src/domain/eligibility";
import { buildDeterministicAnswers, type AnswerProfile, type ApplicationQuestion } from "../src/domain/answers";
import { hashPassword, verifyPassword } from "../src/lib/crypto";

const eligible: EligibilityInput = {
  profileStatus: "confirmed",
  hasResume: true,
  score: 85,
  threshold: 75,
  jobIsOpen: true,
  alreadyApplied: false,
};

describe("checkEligibility", () => {
  it("passes a complete profile above threshold", () => {
    expect(checkEligibility(eligible)).toEqual({ eligible: true });
  });

  it("fails closed on every missing precondition", () => {
    const cases: Array<Partial<EligibilityInput>> = [
      { profileStatus: "ready" },
      { hasResume: false },
      { jobIsOpen: false },
      { alreadyApplied: true },
      { score: null },
      { score: 40 },
    ];

    for (const override of cases) {
      const result = checkEligibility({ ...eligible, ...override });
      expect(result.eligible).toBe(false);
      if (!result.eligible) expect(result.reason.length).toBeGreaterThan(0);
    }
  });

  it("explains a below-threshold score with numbers", () => {
    const result = checkEligibility({ ...eligible, score: 50 });
    expect(result.eligible).toBe(false);
    if (!result.eligible) {
      expect(result.reason).toContain("50");
      expect(result.reason).toContain("75");
    }
  });
});

describe("buildDeterministicAnswers", () => {
  const profile: AnswerProfile = {
    fullName: "Ada Lovelace",
    email: "ada@example.com",
    phone: "+91 90000 00000",
    location: "Hyderabad",
    totalExperienceMonths: 36,
    links: [{ label: "LinkedIn", url: "https://linkedin.com/in/ada" }],
    skills: ["react"],
    headline: "Full Stack Developer",
  };

  const questions: ApplicationQuestion[] = [
    { id: "full_name", label: "Full name", type: "short_text", required: true },
    { id: "email", label: "Email", type: "short_text", required: true },
    { id: "linkedin", label: "LinkedIn profile", type: "short_text", required: false },
    { id: "years", label: "Years of experience", type: "short_text", required: true },
    { id: "why", label: "Why do you want this role?", type: "long_text", required: false },
    { id: "resume", label: "Résumé", type: "file", required: true },
  ];

  it("answers what the profile knows", () => {
    const { answers } = buildDeterministicAnswers(questions, profile);
    const byId = new Map(answers.map((a) => [a.questionId, a.answer]));

    expect(byId.get("full_name")).toBe("Ada Lovelace");
    expect(byId.get("email")).toBe("ada@example.com");
    expect(byId.get("linkedin")).toBe("https://linkedin.com/in/ada");
    expect(byId.get("years")).toBe("3");
    expect(answers.every((a) => a.source === "profile")).toBe(true);
  });

  it("leaves open questions for generation and skips files", () => {
    const { unanswered } = buildDeterministicAnswers(questions, profile);
    expect(unanswered.map((q) => q.id)).toEqual(["why"]);
  });
});

describe("password hashing", () => {
  it("verifies a correct password and rejects a wrong one", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("wrong password here", hash)).toBe(false);
  });

  it("produces a different hash each time", async () => {
    const a = await hashPassword("same password");
    const b = await hashPassword("same password");
    expect(a).not.toBe(b);
  });

  it("rejects malformed stored hashes", async () => {
    expect(await verifyPassword("anything", "garbage")).toBe(false);
  });
});
