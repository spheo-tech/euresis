import { Hono } from "hono";
import { cors } from "hono/cors";
import { createDb } from "@/db/client";
import type { AppBindings, Env } from "@/lib/env";
import { AppError, toPublicError } from "@/lib/errors";
import type { QueueTask } from "@/lib/tasks";
import { applicationRoutes } from "@/routes/applications";
import { authRoutes } from "@/routes/auth";
import { jobRoutes } from "@/routes/jobs";
import { profileRoutes } from "@/routes/profile";
import { sourceRoutes } from "@/routes/sources";
import { consume } from "@/workers/consumer";
import { dispatch } from "@/workers/dispatcher";

const app = new Hono<AppBindings>();

app.use("*", async (c, next) => {
  const handler = cors({
    origin: c.env.APP_URL,
    credentials: true,
    allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  });
  return handler(c, next);
});

app.onError((error, c) => {
  const { error: message, kind, status } = toPublicError(error);

  if (!(error instanceof AppError) || error.status >= 500) {
    console.error({
      message: error instanceof Error ? error.message : String(error),
      path: c.req.path,
      method: c.req.method,
    });
  }

  const details = error instanceof AppError ? error.details : undefined;
  return c.json({ error: message, kind, ...(details ? { details } : {}) }, status as 400);
});

app.notFound((c) => c.json({ error: "Not found", kind: "not_found" }, 404));

app.get("/health", (c) => c.json({ ok: true, environment: c.env.ENVIRONMENT }));

app.route("/auth", authRoutes);
app.route("/profile", profileRoutes);
app.route("/jobs", jobRoutes);
app.route("/applications", applicationRoutes);
app.route("/sources", sourceRoutes);

export default {
  fetch: app.fetch,

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(dispatch(createDb(env), env));
  },

  async queue(batch: MessageBatch<QueueTask>, env: Env): Promise<void> {
    await consume(batch, env);
  },
} satisfies ExportedHandler<Env, QueueTask>;
