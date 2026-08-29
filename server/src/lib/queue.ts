import type { Db } from "@/db/client";
import type { Env } from "@/lib/env";
import { recordQueued } from "@/repositories/tasks";
import type { QueueTask } from "@/lib/tasks";

export async function enqueue(db: Db, env: Env, task: QueueTask): Promise<void> {
  await recordQueued(db, task);
  await env.TASKS.send(task);
}

export async function enqueueMany(db: Db, env: Env, tasks: QueueTask[]): Promise<void> {
  if (tasks.length === 0) return;
  await Promise.all(tasks.map((task) => recordQueued(db, task)));
  await env.TASKS.sendBatch(tasks.map((body) => ({ body })));
}
