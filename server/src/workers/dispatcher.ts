import type { Db } from "../db/client";
import type { Env } from "../lib/env";
import { enqueueMany } from "../lib/queue";
import { TASK, type QueueTask } from "../lib/tasks";
import { deleteExpiredSessions } from "../repositories/sessions";
import { listDueSources } from "../repositories/sources";
import { findStalledTasks, pruneCompletedTasks } from "../repositories/tasks";

const MAX_SOURCES_PER_TICK = 6;
const MAX_REQUEUED_TASKS = 10;

export async function dispatch(db: Db, env: Env): Promise<void> {
  const due = await listDueSources(db, MAX_SOURCES_PER_TICK);

  const tasks: QueueTask[] = due.map((source) => ({
    type: TASK.collectSource,
    sourceId: source.id,
    ...(source.cursor ? { cursor: source.cursor } : {}),
  }));

  const stalled = await findStalledTasks(db, MAX_REQUEUED_TASKS);
  tasks.push(...stalled);

  await enqueueMany(db, env, tasks);

  await deleteExpiredSessions(db);
  await pruneCompletedTasks(db);
}
