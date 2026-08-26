import type { NormalizedJob } from "../repositories/jobs";
import type { SubrequestBudget } from "../lib/http";

export interface CollectContext {
  boardToken: string;
  cursor: string | null;
  budget: SubrequestBudget;
}

export interface CollectResult {
  jobs: NormalizedJob[];
  nextCursor: string | null;
}

export interface JobCollector {
  readonly kind: "greenhouse" | "lever";
  collect(context: CollectContext): Promise<CollectResult>;
}
