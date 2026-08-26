import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { createDb } from "../db/client";
import { hashPassword, randomId, verifyPassword } from "../lib/crypto";
import type { AppBindings } from "../lib/env";
import { conflict, unauthorized, validationError } from "../lib/errors";
import {
  SESSION_COOKIE,
  clientKey,
  enforceRateLimit,
  sessionCookieOptions,
} from "../lib/middleware";
import { enqueue } from "../lib/queue";
import { TASK } from "../lib/tasks";
import { loginSchema, registerSchema } from "../lib/validation";
import { createResume } from "../repositories/resumes";
import { createSession, deleteSession } from "../repositories/sessions";
import { createUser, findByEmail, setProfileStatus } from "../repositories/users";
import { assertValidResume, MAX_RESUME_BYTES } from "./uploads";

const DUMMY_HASH =
  "pbkdf2$210000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

export const authRoutes = new Hono<AppBindings>();

authRoutes.post("/register", async (c) => {
  await enforceRateLimit(c.env, `register:${clientKey(c)}`, 10);

  const form = await c.req.formData();
  const credentials = registerSchema.safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });

  if (!credentials.success) {
    throw validationError("Check your email and password", credentials.error.issues);
  }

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

  if (await findByEmail(db, credentials.data.email)) {
    throw conflict("An account with this email already exists");
  }

  const passwordHash = await hashPassword(credentials.data.password);
  const userId = await createUser(db, credentials.data.email, passwordHash);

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

  const session = await createSession(db, userId);
  setCookie(c, SESSION_COOKIE, session.token, sessionCookieOptions(c.env, session.expiresAt));

  await enqueue(db, c.env, { type: TASK.extractResume, resumeId });

  return c.json({ userId, resumeId, profileStatus: "pending" }, 201);
});

authRoutes.post("/login", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) throw validationError("Enter your email and password");

  await enforceRateLimit(c.env, `login:${clientKey(c)}`, 20);
  await enforceRateLimit(c.env, `login:${parsed.data.email}`, 10);

  const db = createDb(c.env);
  const user = await findByEmail(db, parsed.data.email);

  const hash = user?.password_hash ?? DUMMY_HASH;
  const valid = await verifyPassword(parsed.data.password, hash);

  if (!user || !valid) {
    throw unauthorized("Email or password is incorrect");
  }

  const session = await createSession(db, user.id);
  setCookie(c, SESSION_COOKIE, session.token, sessionCookieOptions(c.env, session.expiresAt));

  return c.json({ userId: user.id, profileStatus: user.profile_status });
});

authRoutes.post("/logout", async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    await deleteSession(createDb(c.env), token);
  }
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});
