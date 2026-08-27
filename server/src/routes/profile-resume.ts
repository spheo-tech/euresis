import type { Hono } from "hono";
import { createDb } from "../db/client";
import { randomId } from "../lib/crypto";
import type { AppBindings } from "../lib/env";
import { validationError } from "../lib/errors";
import { currentUserId } from "../lib/middleware";
import { enqueue } from "../lib/queue";
import { TASK } from "../lib/tasks";
import { createResume } from "../repositories/resumes";
import { setProfileStatus } from "../repositories/users";
import { assertValidResume, MAX_RESUME_BYTES } from "./uploads";

export function registerProfileResume(routes: Hono<AppBindings>): void {
  routes.post("/resume", async (c) => {
    const form = await c.req.formData();
    const file = form.get("resume");

    if (!(file instanceof File)) {
      throw validationError("Upload your résumé to continue");
    }
    if (file.size > MAX_RESUME_BYTES) {
      throw validationError("Résumé must be smaller than 5 MB");
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const mimeType = assertValidResume(bytes, file.name);

    const db = createDb(c.env);
    const userId = currentUserId(c);

    const r2Key = `resumes/${userId}/${randomId()}`;
    await c.env.RESUMES.put(r2Key, bytes, {
      httpMetadata: { contentType: mimeType },
    });

    const resumeId = await createResume(db, {
      userId,
      r2Key,
      filename: file.name.slice(0, 200),
      mimeType,
      sizeBytes: bytes.byteLength,
    });

    await setProfileStatus(db, userId, "pending");
    await enqueue(db, c.env, { type: TASK.extractResume, resumeId });

    return c.json({ resumeId, profileStatus: "pending" }, 201);
  });
}
