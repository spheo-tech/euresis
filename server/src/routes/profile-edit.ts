import type { Hono } from "hono";
import { createDb } from "../db/client";
import type { AppBindings } from "../lib/env";
import { notFound, validationError } from "../lib/errors";
import { currentUserId } from "../lib/middleware";
import { enqueue } from "../lib/queue";
import { TASK } from "../lib/tasks";
import { profileUpdateSchema } from "../lib/validation";
import { replaceEducations, replaceExperiences } from "../repositories/profile";
import { setUserSkills } from "../repositories/skills";
import { confirmProfile, findById, updateProfile } from "../repositories/users";

export function registerProfileEdit(profileRoutes: Hono<AppBindings>) {
  profileRoutes.patch("/", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) throw validationError("Check your profile", parsed.error.issues);

    const db = createDb(c.env);
    const userId = currentUserId(c);

    const { skills, experiences, educations, ...fields } = parsed.data;

    await updateProfile(db, userId, fields);

    if (skills) {
      await setUserSkills(
        db,
        userId,
        skills.map((name) => ({ name, source: "user" as const })),
      );
    }

    if (experiences) await replaceExperiences(db, userId, experiences, "user");
    if (educations) await replaceEducations(db, userId, educations, "user");

    return c.json({ ok: true });
  });

  profileRoutes.post("/confirm", async (c) => {
    const db = createDb(c.env);
    const userId = currentUserId(c);

    const user = await findById(db, userId);
    if (!user) throw notFound("Profile not found");

    await confirmProfile(db, userId);
    await enqueue(db, c.env, { type: TASK.scoreUser, userId });

    return c.json({ ok: true });
  });
}
