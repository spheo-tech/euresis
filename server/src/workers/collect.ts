import { getCollector } from "@/collectors";
import type { Db } from "@/db/client";
import { cosineSimilarity, embed } from "@/lib/ai";
import type { Env } from "@/lib/env";
import { SubrequestBudget } from "@/lib/http";
import { enqueueMany } from "@/lib/queue";
import { TASK, type QueueTask } from "@/lib/tasks";
import { dedupKey, dedupText, isNearDuplicate } from "@/domain/dedup";
import {
  findByDedupKey,
  findCandidatesForNearDuplicate,
  findBySourceExternalId,
  insertJob,
  jobEmbedding,
  linkSource,
  touchJob,
  upsertCompany,
} from "@/repositories/jobs";
import type { NormalizedJob } from "@/types/job";
import { setJobSkills } from "@/repositories/skills";
import { findSource, markRunStarted, scheduleNextRun } from "@/repositories/sources";

const MAX_JOBS_PER_INVOCATION = 25;

async function resolveJob(
  db: Db,
  env: Env,
  sourceId: string,
  companyId: string,
  job: NormalizedJob,
): Promise<{ jobId: string; isNew: boolean }> {
  const existingLink = await findBySourceExternalId(db, sourceId, job.externalId);
  if (existingLink) {
    await touchJob(db, existingLink.job_id);
    return { jobId: existingLink.job_id, isNew: false };
  }

  const key = dedupKey({
    companyId,
    title: job.title,
    location: job.location,
    isRemote: job.isRemote,
  });

  const exact = await findByDedupKey(db, key);
  if (exact) {
    await touchJob(db, exact.id);
    return { jobId: exact.id, isNew: false };
  }

  const embedding = await embed(db, env, dedupText(job.title, job.description));

  if (embedding) {
    const candidates = await findCandidatesForNearDuplicate(db, companyId, null);
    for (const candidate of candidates) {
      const other = jobEmbedding(candidate);
      if (other && isNearDuplicate(cosineSimilarity(embedding, other))) {
        await touchJob(db, candidate.id);
        return { jobId: candidate.id, isNew: false };
      }
    }
  }

  const jobId = await insertJob(db, {
    ...job,
    companyId,
    dedupKey: key,
    embedding,
  });

  if (job.skills.length > 0) {
    await setJobSkills(db, jobId, job.skills);
  }

  return { jobId, isNew: true };
}

export async function runCollector(
  db: Db,
  env: Env,
  sourceId: string,
  cursor: string | null,
): Promise<void> {
  const source = await findSource(db, sourceId);
  if (!source || !source.isEnabled) return;

  const collector = getCollector(source.kind);
  if (!collector) {
    await scheduleNextRun(db, source, null, `No collector for ${source.kind}`);
    return;
  }

  await markRunStarted(db, sourceId);

  try {
    const budget = new SubrequestBudget();
    const result = await collector.collect({
      boardToken: source.boardToken,
      cursor: cursor ?? source.cursor,
      budget,
    });

    const batch = result.jobs.slice(0, MAX_JOBS_PER_INVOCATION);
    const newJobIds: string[] = [];

    for (const job of batch) {
      const companyId =
        source.companyId ?? (await upsertCompany(db, source.label || job.companyName));

      const { jobId, isNew } = await resolveJob(db, env, sourceId, companyId, job);
      await linkSource(db, jobId, sourceId, job.externalId, job.applyUrl);
      if (isNew) newJobIds.push(jobId);
    }

    await scheduleNextRun(db, source, result.nextCursor);

    if (newJobIds.length > 0) {
      const tasks: QueueTask[] = newJobIds.map((jobId) => ({ type: TASK.scoreJob, jobId }));
      await enqueueMany(db, env, tasks);
    }

    if (result.nextCursor) {
      await enqueueMany(db, env, [
        { type: TASK.collectSource, sourceId, cursor: result.nextCursor },
      ]);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await scheduleNextRun(db, source, null, message);
    throw error;
  }
}
