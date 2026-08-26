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
  }
