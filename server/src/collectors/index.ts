import { greenhouseCollector } from "@/collectors/greenhouse";
import { leverCollector } from "@/collectors/lever";
import type { JobCollector } from "@/types/collector";

const COLLECTORS: Record<string, JobCollector> = {
  greenhouse: greenhouseCollector,
  lever: leverCollector,
};

export function getCollector(kind: string): JobCollector | null {
  return COLLECTORS[kind] ?? null;
}
