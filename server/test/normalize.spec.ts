import { describe, expect, it } from "vitest";
import {
  detectEmploymentType,
  detectRemote,
  detectSeniority,
  extractMinExperienceMonths,
  extractSalary,
  normalizeCompanyName,
  normalizeLocation,
  normalizeTitle,
  stripHtml,
} from "../src/domain/normalize";
import { dedupKey } from "../src/domain/dedup";
import { canonicalSkill, extractSkillsFromText } from "../src/domain/skills";

describe("normalizeTitle", () => {
  it("collapses variants of the same role", () => {
    expect(normalizeTitle("Senior Software Engineer - Backend")).toBe("senior software engineer");
    expect(normalizeTitle("Senior Software Engineer (Remote)")).toBe("senior software engineer");
    expect(normalizeTitle("Senior Software Engineer [Full-Time]")).toBe("senior software engineer");
  });

  it("strips hiring noise", () => {
    expect(normalizeTitle("Backend Engineer (m/f/d)")).toBe("backend engineer");
  });
});

describe("normalizeCompanyName", () => {
  it("ignores legal suffixes", () => {
    expect(normalizeCompanyName("Acme Inc.")).toBe(normalizeCompanyName("Acme"));
    expect(normalizeCompanyName("Acme Pvt Ltd")).toBe(normalizeCompanyName("Acme"));
  });
});

describe("normalizeLocation", () => {
  it("keeps the primary city", () => {
    expect(normalizeLocation("Hyderabad, Telangana, India")).toBe("hyderabad");
    expect(normalizeLocation(null)).toBe("");
  });
});

describe("detectRemote", () => {
  it("detects remote from any field", () => {
    expect(detectRemote("Remote - India", null)).toBe(true);
    expect(detectRemote("Hyderabad", "Work from home available")).toBe(true);
    expect(detectRemote("Hyderabad", "On site")).toBe(false);
  });
});

describe("detectSeniority", () => {
  it("classifies titles", () => {
    expect(detectSeniority("Senior Engineer")).toBe("senior");
    expect(detectSeniority("Junior Developer")).toBe("junior");
    expect(detectSeniority("Staff Engineer")).toBe("principal");
    expect(detectSeniority("Software Engineer")).toBeNull();
  });
});

describe("detectEmploymentType", () => {
  it("defaults to full time", () => {
    expect(detectEmploymentType("Software Engineer", "")).toBe("full_time");
    expect(detectEmploymentType("Contract Developer", "")).toBe("contract");
    expect(detectEmploymentType("Engineering Intern", "")).toBe("internship");
  });
});

describe("extractSalary", () => {
  it("reads rupee lakh ranges", () => {
    expect(extractSalary("₹8L - ₹12L per year")).toEqual({
      min: 800_000,
      max: 1_200_000,
      currency: "INR",
    });
  });

  it("reads dollar thousands", () => {
    expect(extractSalary("$120k - $160k")).toEqual({
      min: 120_000,
      max: 160_000,
      currency: "USD",
    });
  });

  it("returns nulls when absent", () => {
    expect(extractSalary("Competitive salary")).toEqual({ min: null, max: null, currency: null });
  });
});

describe("extractMinExperienceMonths", () => {
  it("reads years of experience", () => {
    expect(extractMinExperienceMonths("We want 3+ years experience")).toBe(36);
    expect(extractMinExperienceMonths("No requirement stated")).toBeNull();
  });
});

describe("stripHtml", () => {
  it("produces readable text", () => {
    expect(stripHtml("<p>Hello</p><ul><li>One</li></ul>")).toContain("Hello");
    expect(stripHtml("<script>bad()</script><p>Safe</p>")).not.toContain("bad()");
    expect(stripHtml("Caf&amp;eacute;&nbsp;work")).toContain("work");
  });
});

describe("dedupKey", () => {
  it("matches the same role written differently", () => {
    const a = dedupKey({ companyId: "c1", title: "Senior Engineer (Remote)", location: null, isRemote: true });
    const b = dedupKey({ companyId: "c1", title: "Senior Engineer", location: "Anywhere", isRemote: true });
    expect(a).toBe(b);
  });

  it("separates different companies", () => {
    const a = dedupKey({ companyId: "c1", title: "Engineer", location: "Pune", isRemote: false });
    const b = dedupKey({ companyId: "c2", title: "Engineer", location: "Pune", isRemote: false });
    expect(a).not.toBe(b);
  });
});

describe("skills", () => {
  it("canonicalises aliases", () => {
    expect(canonicalSkill("React.js")).toBe("react");
    expect(canonicalSkill("NodeJS")).toBe("node.js");
    expect(canonicalSkill("  TypeScript ")).toBe("typescript");
  });

  it("extracts skills from prose", () => {
    const found = extractSkillsFromText("We use React, Node.js and PostgreSQL on AWS.");
    expect(found).toContain("react");
    expect(found).toContain("node.js");
    expect(found).toContain("postgresql");
    expect(found).toContain("aws");
  });

  it("does not match substrings of other words", () => {
    expect(extractSkillsFromText("We value teamwork and gogetters")).not.toContain("go");
  });
});
