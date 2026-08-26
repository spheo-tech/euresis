import { createDb } from "../db/client";
import type { Env } from "../lib/env";
import { isRetryable } from "../lib/errors";
import { TASK, type QueueTask } from "../lib/tasks";
import { markDone, markFailed, markRunning } from "../repositories/tasks";
import { runCollector } from "./collect";
import { dispatch } from "./dispatcher";
import { prepareApplication } from "./prepare";
import { extractResume } from "./resume";
import { scoreAllJobsForUser, scoreJobForAllUsers } from "./score";
import { structureProfile } from "./structure";

export async function handleTask(env: Env, task: QueueTask): Promise<void> {
  const db = createDb(env);
  await markRunning(db, task);

  try {
    switch (task.type) {
      case TASK.extractResume:
        await extractResume(db, env, task.resumeId, task.page ?? 0);
        break;
      case TASK.structureProfile:
        await structureProfile(db, env, task.resumeId);
        break;
      case TASK.collectSource:
        await runCollector(db, env, task.sourceId, task.cursor ?? null);
        break;
      case TASK.scoreJob:
        await scoreJobForAllUsers(db, env, task.jobId);
        break;
      case TASK.scoreUser:
        await scoreAllJobsForUser(db, env, task.userId);
        break;
      case TASK.prepareApplication:
        await prepareApplication(db, env, task.userId, task.jobId);
        break;
      case TASK.reconcile:
        await dispatch(db, env);
        break;
    }

    await markDone(db, task);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await markFailed(db, task, message);
    throw error;
  }
}

export async function consume(
  batch: MessageBatch<QueueTask>,
  env: Env,
): Promise<void> {
  for (const message of batch.messages) {
    try {
      await handleTask(env, message.body);
      message.ack();
    } catch (error) {
      if (isRetryable(error)) {
        message.retry({ delaySeconds: 60 });
      } else {
        message.retry();
      }
    }
  }
}
