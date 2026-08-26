import { Hono } from "hono";
import { createDb } from "../db/client";
import { randomId } from "../lib/crypto";
import type { AppBindings } from "../lib/env";
import { notFound, validationError } from "../lib/errors";
import { currentUserId, requireAuth } from "../lib/middleware";
import { enqueue } from "../lib/queue";
import { TASK } from "../lib/tasks";
import { preferencesSchema, profileUpdateSchema } from "../lib/validation";
import { listEducations, listExperiences, replaceEducations, replaceExperiences } from "../repositories/profile";
import { createResume, findActiveResume } from "../repositories/resumes";
import { listUserSkills, setUserSkills } from "../repositories/skills";
import {
  confirmProfile,
  findById,
  setProfileStatus,
  updatePreferences,
  updateProfile,
} from "../repositories/users";
import { assertValidResume, MAX_RESUME_BYTES } from "./uploads";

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

profileRoutes.patch("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) throw validationError("Check the profile fields", parsed.error.issues);

  const db = createDb(c.env);
  const userId = currentUserId(c);
  const data = parsed.data;

  await updateProfile(db, userId, {
    fullName: data.fullName,
    headline: data.headline,
    phone: data.phone,
    location: data.location,
    totalExperienceMonths: data.totalExperienceMonths,
    links: data.links,
    preferredRoles: data.preferredRoles,
    preferredLocations: data.preferredLocations,
    minimumSalary: data.minimumSalary,
  });

  if (data.skills) {
    await setUserSkills(
      db,
      userId,
      data.skills.map((name) => ({ name, source: "user" as const })),
    );
  }

  if (data.experiences) {
    await replaceExperiences(db, userId, data.experiences, "user");
  }

  if (data.educations) {
    await replaceEducations(db, userId, data.educations, "user");
  }

  return c.json({ ok: true });
});

profileRoutes.post("/confirm", async (c) => {
  const db = createDb(c.env);
  const userId = currentUserId(c);

  const user = await findById(db, userId);
  if (!user) throw notFound("Profile not found");
  if (!user.fullName) throw validationError("Add your name before confirming");

  await confirmProfile(db, userId);
  await enqueue(db, c.env, { type: TASK.scoreUser, userId });

  return c.json({ ok: true });
});

profileRoutes.patch("/preferences", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = preferencesSchema.safeParse(body);
  if (!parsed.success) throw validationError("Check your preferences", parsed.error.issues);

  const db = createDb(c.env);
  await updatePreferences(db, currentUserId(c), parsed.data);

  return c.json({ ok: true });
});

profileRoutes.post("/resume", async (c) => {
  const form = await c.req.formData();
  const file = form.get("resume");

  if (!(file instanceof File)) throw validationError("Choose a file to upload");
  if (file.size > MAX_RESUME_BYTES) throw validationError("Résumé must be smaller than 5 MB");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = assertValidResume(bytes, file.name);

  const db = createDb(c.env);
  const userId = currentUserId(c);

  const r2Key = `resumes/${userId}/${randomId()}`;
  await c.env.RESUMES.put(r2Key, bytes, { httpMetadata: { contentType: mimeType } });

  const resumeId = await createResume(db, {
    userId,
    r2Key,
    filename: file.name.slice(0, 200),
    mimeType,
    sizeBytes: bytes.byteLength,
  });

  await setProfileStatus(db, userId, "pending");
  await enqueue(db, c.env, { type: TASK.extractResume, resumeId });

  return c.json({ resumeId }, 201);
});
