import { createInfiniteQuery, createQuery } from "react-query-kit";
import { request } from "~/lib/api-client";
import type { JobDetailResponse, JobListItem } from "~/types/api";

interface FeedResponse {
  jobs: JobListItem[];
  nextOffset: number | null;
}

export interface FeedFilters {
  minScore?: number;
  remote?: boolean;
  q?: string;
}

const PAGE_SIZE = 20;

export const useJobFeed = createInfiniteQuery<FeedResponse, FeedFilters, Error, number>({
  queryKey: ["jobs", "feed"],
  fetcher: (variables, { pageParam, signal }) => {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(pageParam) });
    if (variables?.minScore !== undefined) params.set("minScore", String(variables.minScore));
    if (variables?.remote) params.set("remote", "true");
    if (variables?.q) params.set("q", variables.q);
    return request<FeedResponse>(`/jobs?${params}`, { signal });
  },
  initialPageParam: 0,
  getNextPageParam: (lastPage) => lastPage.nextOffset,
  placeholderData: (previous) => previous,
});

export const useJob = createQuery<JobDetailResponse, { id: string }>({
  queryKey: ["jobs", "detail"],
  fetcher: ({ id }, { signal }) => request<JobDetailResponse>(`/jobs/${id}`, { signal }),
});
