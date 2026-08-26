import { describe, expect, it } from "vitest";
import { greenhouseCollector } from "../src/collectors/greenhouse";
import { leverCollector } from "../src/collectors/lever";
import { SubrequestBudget } from "../src/lib/http";

const GREENHOUSE = {
  jobs: [
    {
      id: 4001,
      title: "Senior Full Stack Engineer (Remote)",
      absolute_url: "https://boards.greenhouse.io/acme/jobs/4001",
      updated_at: "2026-08-01T10:00:00Z",
      location: { name: "Hyderabad, India" },
      content: "&lt;p&gt;We use &lt;strong&gt;React&lt;/strong&gt;, Node.js and PostgreSQL. 3+ years experience. ₹8L - ₹12L&lt;/p&gt;",
    },
  ],
};

const LEVER = [
  {
    id: "abc-123",
    text: "Backend Engineer",
    hostedUrl: "https://jobs.lever.co/acme/abc-123",
    applyUrl: "https://jobs.lever.co/acme/abc-123/apply",
    createdAt: 1754000000000,
    descriptionPlain: "Work with TypeScript and AWS. 5+ years required.",
    categories: { location: "Remote", commitment: "Full-time" },
    lists: [{ text: "Requirements", content: "<li>Docker</li><li>Kubernetes</li>" }],
  },
];

function stubFetch(payload) {
  globalThis.fetch = async () =>
    new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } });
}

describe("greenhouse collector", () => {
  it("normalizes a real-shaped response", async () => {
    stubFetch(GREENHOUSE);
    const { jobs } = await greenhouseCollector.collect({
      boardToken: "acme",
      cursor: null,
      budget: new SubrequestBudget(),
    });

    const job = jobs[0];
    expect(job.externalId).toBe("4001");
    expect(job.normalizedTitle).toBe("senior full stack engineer");
    expect(job.isRemote).toBe(true);
    expect(job.seniority).toBe("senior");
    expect(job.minExperienceMonths).toBe(36);
    expect(job.salaryMin).toBe(800000);
    expect(job.salaryCurrency).toBe("INR");
    expect(job.skills).toEqual(expect.arrayContaining(["react", "node.js", "postgresql"]));
    expect(job.description).not.toContain("<p>");
  });
});

describe("lever collector", () => {
  it("normalizes a real-shaped response", async () => {
    stubFetch(LEVER);
    const { jobs, nextCursor } = await leverCollector.collect({
      boardToken: "acme",
      cursor: null,
      budget: new SubrequestBudget(),
    });

    const job = jobs[0];
    expect(job.externalId).toBe("abc-123");
    expect(job.isRemote).toBe(true);
    expect(job.employmentType).toBe("full_time");
    expect(job.minExperienceMonths).toBe(60);
    expect(job.skills).toEqual(expect.arrayContaining(["typescript", "aws", "docker", "kubernetes"]));
    expect(job.applyUrl).toContain("/apply");
    expect(nextCursor).toBeNull();
  });

  it("respects the subrequest budget", async () => {
    stubFetch(LEVER);
    const budget = new SubrequestBudget(0);
    const result = await leverCollector.collect({ boardToken: "acme", cursor: "5", budget });
    expect(result.jobs).toHaveLength(0);
    expect(result.nextCursor).toBe("5");
  });
});
