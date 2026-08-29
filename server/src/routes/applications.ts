import { Hono } from "hono";
import { createDb } from "@/db/client";
import type { AppBindings } from "@/lib/env";
import { conflict, forbidden, notFound, validationError } from "@/lib/errors";
import { currentUserId, requireAuth } from "@/lib/middleware";
import { answersUpdateSchema } from "@/schemas/application";
import { registerSubmitRoute } from "@/routes/applications-submit";
import {
  findApplicationById,
  listApplications,
  listEvents,
  updateAnswers,
} from "@/repositories/applications";
import { findJob } from "@/repositories/jobs";
import { prepareApplication } from "@/services/application-preparation";

export const applicationRoutes = new Hono<AppBindings>();

applicationRoutes.use("*", requireAuth);

applicationRoutes.get("/", async (c) => {
  const db = createDb(c.env);
  const applications = await listApplications(db, currentUserId(c), c.req.query("status"));

  return c.json({
    applications: applications.map(({ userId, answers, requirements, submitter, ...rest }) => rest),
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
          companyName: job.companyName,
          location: job.location,
          applyUrl: job.applyUrl,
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

registerSubmitRoute(applicationRoutes);
