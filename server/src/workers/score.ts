import type { Db } from "../db/client";
import type { Env } from "../lib/env";
import { enqueueMany } from "../lib/queue";
import { TASK, type QueueTask } from "../lib/tasks";
import { scoreJob as computeScore, type ScoringJob, type ScoringProfile } from "../domain/scoring";
import { findJob, listOpenJobIds, saveScore } from "../repositories/jobs";
import { listJobSkills, listUserSkills } from "../repositories/skills";
import { findById, listConfirmedUserIds } from "../repositories/users";
import { findApplication } from "../repositories/applications";

const JOBS_PER_USER_PASS = 60;

async function loadProfile(db: Db, userId: string): Promise<ScoringProfile | null> {
  const user = await findById(db, userId);
  if (!user) return null;

  return {
    skills: await listUserSkills(db, userId),
    totalExperienceMonths: user.totalExperienceMonths,
    preferredRoles: user.preferredRoles,
    preferredLocations: user.preferredLocations,
    minimumSalary: user.minimumSalary,
    location: user.location,
  };
}

async function loadJob(db: Db, jobId: string): Promise<ScoringJob | null> {
  const row = await findJob(db, jobId);
  if (!row) return null;

  return {
    title: row.title,
    normalizedTitle: row.normalized_title,
    skills: await listJobSkills(db, jobId),
    location: row.location,
    normalizedLocation: row.normalized_location,
    isRemote: row.is_remote === 1,
    employmentType: row.employment_type,
    seniority: row.seniority,
    minExperienceMonths: row.min_experience_months,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
  };
}

async function maybePrepare(
  db: Db,
  env: Env,
  userId: string,
  jobId: string,
  score: number,
): Promise<QueueTask | null> {
  const user = await findById(db, userId);
  if (!user?.autoPrepareEnabled) return null;
  if (score < user.autoPrepareThreshold) return null;
  if (user.profileStatus !== "confirmed") return null;

  const existing = await findApplication(db, userId, jobId);
  if (existing) return null;

  return { type: TASK.prepareApplication, userId, jobId };
}

export async function scoreJobForAllUsers(db: Db, env: Env, jobId: string): Promise<void> {
  const job = await loadJob(db, jobId);
  if (!job) return;

  const userIds = await listConfirmedUserIds(db);
  const followUps: QueueTask[] = [];

  for (const userId of userIds) {
    const profile = await loadProfile(db, userId);
    if (!profile) continue;

    const result = computeScore(profile, job);
    await saveScore(db, userId, jobId, result.score, result.breakdown, result.reasons);

    const task = await maybePrepare(db, env, userId, jobId, result.score);
    if (task) followUps.push(task);
  }

  await enqueueMany(db, env, followUps);
}

export async function scoreAllJobsForUser(db: Db, env: Env, userId: string): Promise<void> {
  const profile = await loadProfile(db, userId);
  if (!profile) return;

  const jobIds = await listOpenJobIds(db, JOBS_PER_USER_PASS);
  const followUps: QueueTask[] = [];

  for (const jobId of jobIds) {
    const job = await loadJob(db, jobId);
    if (!job) continue;

    const result = computeScore(profile, job);
    await saveScore(db, userId, jobId, result.score, result.breakdown, result.reasons);

    const task = await maybePrepare(db, env, userId, jobId, result.score);
    if (task) followUps.push(task);
  }

  await enqueueMany(db, env, followUps);
}
