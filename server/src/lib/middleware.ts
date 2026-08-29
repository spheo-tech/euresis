import { getCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { createDb } from "@/db/client";
import { execute, nowIso, queryOne } from "@/db/client";
import type { AppBindings } from "@/lib/env";
import { rateLimited, unauthorized } from "@/lib/errors";
import { findValidSession } from "@/repositories/sessions";

export const SESSION_COOKIE = "euresis_session";

export const requireAuth = createMiddleware<AppBindings>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) throw unauthorized();

  const db = createDb(c.env);
  const userId = await findValidSession(db, token);
  if (!userId) throw unauthorized("Session expired");

  c.set("userId", userId);
  await next();
});

export function currentUserId(c: { get: (key: "userId") => string | undefined }): string {
  const userId = c.get("userId");
  if (!userId) throw unauthorized();
  return userId;
}

export async function enforceRateLimit(
  env: AppBindings["Bindings"],
  bucket: string,
  limit: number,
  windowMinutes = 15,
): Promise<void> {
  const db = createDb(env);
  const windowMs = windowMinutes * 60_000;
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs).toISOString();

  await execute(
    db,
    `INSERT INTO rate_limits (bucket, window_start, count) VALUES (?, ?, 1)
     ON CONFLICT (bucket, window_start) DO UPDATE SET count = count + 1`,
    [bucket, windowStart],
  );

  const row = await queryOne<{ count: number }>(
    db,
    "SELECT count FROM rate_limits WHERE bucket = ? AND window_start = ?",
    [bucket, windowStart],
  );

  if ((row?.count ?? 0) > limit) {
    throw rateLimited("Too many attempts. Please wait a few minutes.");
  }

  await execute(db, "DELETE FROM rate_limits WHERE window_start < ?", [
    new Date(Date.now() - windowMs * 4).toISOString(),
  ]);
}

export function clientKey(c: { req: { header: (name: string) => string | undefined } }): string {
  return c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for") ?? "unknown";
}

export function sessionCookieOptions(env: AppBindings["Bindings"], expiresAt: string) {
  return {
    httpOnly: true,
    secure: env.ENVIRONMENT !== "development",
    sameSite: "Lax" as const,
    path: "/",
    expires: new Date(expiresAt),
  };
}

export { nowIso };
