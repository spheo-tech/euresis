import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { createDb } from "../db/client";
import { hashPassword, verifyPassword } from "../lib/crypto";
import type { AppBindings } from "../lib/env";
import { conflict, unauthorized, validationError } from "../lib/errors";
import {
  SESSION_COOKIE,
  clientKey,
  enforceRateLimit,
  sessionCookieOptions,
} from "../lib/middleware";
import { loginSchema, registerSchema } from "../lib/validation";
import { createSession, deleteSession } from "../repositories/sessions";
import { createUser, findByEmail } from "../repositories/users";

const DUMMY_HASH =
  "pbkdf2$210000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

export const authRoutes = new Hono<AppBindings>();

authRoutes.post("/register", async (c) => {
  await enforceRateLimit(c.env, `register:${clientKey(c)}`, 10);

  const body = await c.req.json().catch(() => null);
  const credentials = registerSchema.safeParse(body);

  if (!credentials.success) {
    throw validationError("Check your details", credentials.error.issues);
  }

  const db = createDb(c.env);

  if (await findByEmail(db, credentials.data.email)) {
    throw conflict("An account with this email already exists");
  }

  const passwordHash = await hashPassword(credentials.data.password);
  const userId = await createUser(
    db,
    credentials.data.email,
    passwordHash,
    credentials.data.fullName,
  );

  const session = await createSession(db, userId);
  setCookie(c, SESSION_COOKIE, session.token, sessionCookieOptions(c.env, session.expiresAt));

  return c.json({ userId, profileStatus: "pending" }, 201);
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
