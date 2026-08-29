import { Hono } from "hono";
import { createDb } from "@/db/client";
import { scoreLabel } from "@/domain/scoring";
import type { AppBindings } from "@/lib/env";
import { notFound } from "@/lib/errors";
import { currentUserId, requireAuth } from "@/lib/middleware";
import { findApplication } from "@/repositories/applications";
import { findJob, getScore, listFeed } from "@/repositories/jobs";
import { listJobSkills } from "@/repositories/skills";
import type { FeedJob, Job } from "@/types/job";

export const jobRoutes = new Hono<AppBindings>();

jobRoutes.use("*", requireAuth);

function toFeedItem(job: FeedJob) {
  const { companyId, normalizedTitle, normalizedLocation, isOpen, description, ...rest } = job;
  return { ...rest, label: scoreLabel(job.score) };
}

function toJobDetail(job: Job, skills: string[]) {
  const { companyId, normalizedTitle, normalizedLocation, ...rest } = job;
  return { ...rest, skills };
}

jobRoutes.get("/", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);

  const limit = Math.min(Number(c.req.query("limit") ?? 20), 50);
  const offset = Math.max(Number(c.req.query("offset") ?? 0), 0);
  const minScore = c.req.query("minScore");
  const search = c.req.query("q");

  const jobs = await listFeed(db, userId, {
    limit,
    offset,
    minScore: minScore ? Number(minScore) : undefined,
    remoteOnly: c.req.query("remote") === "true",
    ...(search ? { search } : {}),
  });

  return c.json({
    jobs: jobs.map(toFeedItem),
    nextOffset: jobs.length === limit ? offset + limit : null,
  });
});

jobRoutes.get("/:id", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);
  const jobId = c.req.param("id");

  const job = await findJob(db, jobId);
  if (!job) throw notFound("Job not found");

  const [skills, score, application] = await Promise.all([
    listJobSkills(db, jobId),
    getScore(db, userId, jobId),
    findApplication(db, userId, jobId),
  ]);

  return c.json({
    job: toJobDetail(job, skills),
    score: score ? { ...score, label: scoreLabel(score.score) } : null,
    application: application
      ? { id: application.id, status: application.status, submittedAt: application.submittedAt }
      : null,
  });
});
