import { Hono } from "hono";
import { createDb, parseJsonColumn } from "../db/client";
import type { AppBindings } from "../lib/env";
import { notFound } from "../lib/errors";
import { currentUserId, requireAuth } from "../lib/middleware";
import { scoreLabel } from "../domain/scoring";
import { findApplication } from "../repositories/applications";
import { findJob, getScore, listFeed, type FeedRow, type JobRow } from "../repositories/jobs";
import { listJobSkills } from "../repositories/skills";

export const jobRoutes = new Hono<AppBindings>();

jobRoutes.use("*", requireAuth);

function toFeedItem(row: FeedRow) {
  return {
    id: row.id,
    title: row.title,
    companyName: row.company_name,
    location: row.location,
    isRemote: row.is_remote === 1,
    employmentType: row.employment_type,
    seniority: row.seniority,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    salaryCurrency: row.salary_currency,
    postedAt: row.posted_at,
    score: row.score,
    label: scoreLabel(row.score),
    reasons: parseJsonColumn<string[]>(row.reasons, []),
    appliedStatus: row.applied_status,
  };
}

function toJobDetail(row: JobRow, skills: string[]) {
  return {
    id: row.id,
    title: row.title,
    companyName: row.company_name,
    location: row.location,
    isRemote: row.is_remote === 1,
    employmentType: row.employment_type,
    seniority: row.seniority,
    minExperienceMonths: row.min_experience_months,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    salaryCurrency: row.salary_currency,
    description: row.description,
    applyUrl: row.apply_url,
    postedAt: row.posted_at,
    isOpen: row.is_open === 1,
    skills,
  };
}

jobRoutes.get("/", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);

  const limit = Math.min(Number(c.req.query("limit") ?? 20), 50);
  const offset = Math.max(Number(c.req.query("offset") ?? 0), 0);
  const minScore = c.req.query("minScore");
  const search = c.req.query("q");

  const rows = await listFeed(db, userId, {
    limit,
    offset,
    minScore: minScore ? Number(minScore) : undefined,
    remoteOnly: c.req.query("remote") === "true",
    ...(search ? { search } : {}),
  });

  return c.json({
    jobs: rows.map(toFeedItem),
    nextOffset: rows.length === limit ? offset + limit : null,
  });
});

jobRoutes.get("/:id", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);
  const jobId = c.req.param("id");

  const row = await findJob(db, jobId);
  if (!row) throw notFound("Job not found");

  const [skills, score, application] = await Promise.all([
    listJobSkills(db, jobId),
    getScore(db, userId, jobId),
    findApplication(db, userId, jobId),
  ]);

  return c.json({
    job: toJobDetail(row, skills),
    score: score ? { ...score, label: scoreLabel(score.score) } : null,
    application: application
      ? { id: application.id, status: application.status, submittedAt: application.submittedAt }
      : null,
  });
});
