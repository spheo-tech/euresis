import { Hono } from "hono";
import { createDb } from "../db/client";
import type { AppBindings } from "../lib/env";
import { conflict, forbidden, notFound, validationError } from "../lib/errors";
import { currentUserId, requireAuth } from "../lib/middleware";
import { answersUpdateSchema } from "../lib/validation";
import { getSubmitter } from "../domain/submitters";
import {
  findApplicationById,
  listApplications,
  listEvents,
  markFailed,
  markSubmitted,
  recordEvent,
  updateAnswers,
} from "../repositories/applications";
import { findJob } from "../repositories/jobs";
import { prepareApplication } from "../workers/prepare";

export const applicationRoutes = new Hono<AppBindings>();

applicationRoutes.use("*", requireAuth);

applicationRoutes.get("/", async (c) => {
  const db = createDb(c.env);
  const rows = await listApplications(db, currentUserId(c), c.req.query("status"));

  return c.json({
    applications: rows.map((row) => ({
      id: row.id,
      jobId: row.job_id,
      title: row.title,
      companyName: row.company_name,
      status: row.status,
      score: row.score,
      applyUrl: row.apply_url,
      preparedAt: row.prepared_at,
      submittedAt: row.submitted_at,
      ineligibleReason: row.ineligible_reason,
    })),
  });
});

applicationRoutes.post("/prepare/:jobId", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);

  const applicationId = await prepareApplication(db, c.env, userId, c.req.param("jobId"));
  if (!applicationId) throw notFound("Job not found");

  const application = await findApplicationById(db, applicationId);
  return c.json({ application });
});

applicationRoutes.get("/:id", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);

  const application = await findApplicationById(db, c.req.param("id"));
  if (!application) throw notFound("Application not found");
  if (application.userId !== userId) throw forbidden();

  const [job, events] = await Promise.all([
    findJob(db, application.jobId),
    listEvents(db, application.id),
  ]);

  return c.json({
    application,
    job: job
      ? {
          id: job.id,
          title: job.title,
          companyName: job.company_name,
          location: job.location,
          applyUrl: job.apply_url,
        }
      : null,
    events,
  });
});

applicationRoutes.patch("/:id/answers", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = answersUpdateSchema.safeParse(body);
  if (!parsed.success) throw validationError("Check your answers", parsed.error.issues);

  const db = createDb(c.env);
  const userId = currentUserId(c);

  const application = await findApplicationById(db, c.req.param("id"));
  if (!application) throw notFound("Application not found");
  if (application.userId !== userId) throw forbidden();
  if (application.status === "submitted") throw conflict("This application was already sent");

  const edits = new Map(parsed.data.answers.map((item) => [item.questionId, item.answer]));
  const merged = application.answers.map((answer) =>
    edits.has(answer.questionId)
      ? { ...answer, answer: edits.get(answer.questionId)!, source: "user" as const }
      : answer,
  );

  await updateAnswers(db, application.id, merged);
  return c.json({ answers: merged });
});

applicationRoutes.post("/:id/submit", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);

  const application = await findApplicationById(db, c.req.param("id"));
  if (!application) throw notFound("Application not found");
  if (application.userId !== userId) throw forbidden();
  if (application.status === "submitted") throw conflict("This application was already sent");
  if (application.status !== "ready") throw conflict("This application is not ready to send");

  const job = await findJob(db, application.jobId);
  if (!job) throw notFound("Job not found");

  const missing = application.requirements
    .filter((question) => question.required && question.type !== "file")
    .filter((question) => !application.answers.some((a) => a.questionId === question.id && a.answer));

  if (missing.length > 0) {
    throw validationError(`Answer required: ${missing.map((q) => q.label).join(", ")}`);
  }

  const claimed = await markSubmitted(db, application.id);
  if (claimed === 0) throw conflict("This application was already sent");

  try {
    const submitter = getSubmitter(application.submitter);
    const result = await submitter.submit({
      applicationId: application.id,
      jobTitle: job.title,
      companyName: job.company_name,
      applyUrl: job.apply_url,
      answers: application.answers,
    });

    await recordEvent(db, application.id, `submit.${result.outcome}`, result.detail);

    return c.json({
      outcome: result.outcome,
      handoffUrl: result.handoffUrl ?? job.apply_url,
      answers: application.answers,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await markFailed(db, application.id, message);
    await recordEvent(db, application.id, "submit.failed", { message });
    throw error;
  }
});
