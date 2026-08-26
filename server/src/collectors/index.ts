import { greenhouseCollector } from "./greenhouse";
import { leverCollector } from "./lever";
import type { JobCollector } from "./types";

const COLLECTORS: Record<string, JobCollector> = {
  greenhouse: greenhouseCollector,
  lever: leverCollector,
};

export function getCollector(kind: string): JobCollector | null {
  return COLLECTORS[kind] ?? null;
}

export type { CollectContext, CollectResult, JobCollector } from "./types";
