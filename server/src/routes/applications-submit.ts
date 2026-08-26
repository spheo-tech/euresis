import type { Hono } from "hono";
import { createDb } from "../db/client";
import type { AppBindings } from "../lib/env";
import { conflict, forbidden, notFound, validationError } from "../lib/errors";
import { currentUserId } from "../lib/middleware";
import { getSubmitter } from "../domain/submitters";
import {
  findApplicationById,
  markFailed,
  markSubmitted,
  recordEvent,
} from "../repositories/applications";
import { findJob } from "../repositories/jobs";

export function registerSubmitRoute(applicationRoutes: Hono<AppBindings>) {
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
  }
