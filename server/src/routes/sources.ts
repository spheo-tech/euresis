import { Hono } from "hono";
import { z } from "zod";
import { createDb } from "../db/client";
import type { AppBindings } from "../lib/env";
import { validationError } from "../lib/errors";
import { requireAuth } from "../lib/middleware";
import { enqueue } from "../lib/queue";
import { TASK } from "../lib/tasks";
import { addSource, listDueSources } from "../repositories/sources";

const addSourceSchema = z.object({
  kind: z.enum(["greenhouse", "lever"]),
  boardToken: z.string().min(1).max(120),
  label: z.string().min(1).max(200),
  intervalMinutes: z.number().int().min(15).max(10_080).optional(),
});

export const sourceRoutes = new Hono<AppBindings>();

sourceRoutes.use("*", requireAuth);

sourceRoutes.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = addSourceSchema.safeParse(body);
  if (!parsed.success) throw validationError("Check the source details", parsed.error.issues);

  const db = createDb(c.env);
  const sourceId = await addSource(db, parsed.data);

  await enqueue(db, c.env, { type: TASK.collectSource, sourceId });

  return c.json({ sourceId }, 201);
});

sourceRoutes.get("/due", async (c) => {
  const db = createDb(c.env);
  const sources = await listDueSources(db, 20);

  return c.json({
    sources: sources.map((source) => ({
      id: source.id,
      kind: source.kind,
      label: source.label,
      nextRunAt: source.next_run_at,
      lastError: source.last_error,
    })),
  });
});
