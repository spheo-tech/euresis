import { Hono } from "hono";
import { createDb } from "../db/client";
import type { AppBindings } from "../lib/env";
import { notFound } from "../lib/errors";
import { currentUserId, requireAuth } from "../lib/middleware";
import { listEducations, listExperiences } from "../repositories/profile";
import { findActiveResume } from "../repositories/resumes";
import { listUserSkills } from "../repositories/skills";
import { findById } from "../repositories/users";
import { registerProfileEdit } from "./profile-edit";
import { registerProfileResume } from "./profile-resume";
import { registerProfileSettings } from "./profile-settings";

const STAGE_MESSAGES: Record<string, string> = {
  pending: "Queued to read your résumé",
  extracting: "Reading your résumé",
  structuring: "Understanding your experience",
  ready: "Ready for you to review",
  confirmed: "Profile confirmed",
  failed: "We could not read this file",
};

export const profileRoutes = new Hono<AppBindings>();

profileRoutes.use("*", requireAuth);

profileRoutes.get("/parse-status", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);

  const user = await findById(db, userId);
  if (!user) throw notFound("Profile not found");

  const resume = await findActiveResume(db, userId);

  return c.json({
    stage: user.profileStatus,
    message: STAGE_MESSAGES[user.profileStatus] ?? "Working",
    terminal: ["ready", "confirmed", "failed"].includes(user.profileStatus),
    error: resume?.parse_error ?? null,
  });
});

profileRoutes.get("/", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);

  const user = await findById(db, userId);
  if (!user) throw notFound("Profile not found");

  const [skills, experiences, educations, resume] = await Promise.all([
    listUserSkills(db, userId),
    listExperiences(db, userId),
    listEducations(db, userId),
    findActiveResume(db, userId),
  ]);

  return c.json({
    profile: {
      ...user,
      skills,
      experiences: experiences.map((row) => ({
        id: row.id,
        organisation: row.organisation,
        title: row.title,
        location: row.location,
        startedOn: row.started_on,
        endedOn: row.ended_on,
        isCurrent: row.is_current === 1,
        summary: row.summary,
        source: row.source,
      })),
      educations: educations.map((row) => ({
        id: row.id,
        institution: row.institution,
        qualification: row.qualification,
        fieldOfStudy: row.field_of_study,
        startedOn: row.started_on,
        endedOn: row.ended_on,
        source: row.source,
      })),
    },
    resume: resume
      ? { id: resume.id, filename: resume.filename, parseStatus: resume.parse_status }
      : null,
  });
});

registerProfileEdit(profileRoutes);
registerProfileResume(profileRoutes);
registerProfileSettings(profileRoutes);
