import { normalizeLocation, normalizeTitle } from "@/domain/normalize";

export const NEAR_DUPLICATE_THRESHOLD = 0.93;

export interface DedupInput {
  companyId: string;
  title: string;
  location: string | null;
  isRemote: boolean;
}

export function dedupKey(input: DedupInput): string {
  const title = normalizeTitle(input.title);
  const location = input.isRemote ? "remote" : normalizeLocation(input.location);
  return `${input.companyId}::${title}::${location}`;
}

export function isNearDuplicate(similarity: number): boolean {
  return similarity >= NEAR_DUPLICATE_THRESHOLD;
}

export function dedupText(title: string, description: string | null): string {
  return `${title}\n\n${(description ?? "").slice(0, 1500)}`.trim();
}
