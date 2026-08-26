import { createMutation, createQuery } from "react-query-kit";
import { request } from "~/lib/api-client";
import type {
  Application,
  ApplicationDetailResponse,
  ApplicationListItem,
  SubmitResponse,
} from "~/types/api";

export const useApplications = createQuery<
  { applications: ApplicationListItem[] },
  { status?: string } | void
>({
  queryKey: ["applications"],
  fetcher: (variables, { signal }) => {
    const status = variables && "status" in variables ? variables.status : undefined;
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    return request<{ applications: ApplicationListItem[] }>(`/applications${query}`, { signal });
  },
});

export const useApplication = createQuery<ApplicationDetailResponse, { id: string }>({
  queryKey: ["applications", "detail"],
  fetcher: ({ id }, { signal }) => request<ApplicationDetailResponse>(`/applications/${id}`, { signal }),
});

export const usePrepareApplication = createMutation<{ application: Application }, { jobId: string }>({
  mutationFn: ({ jobId }) =>
    request<{ application: Application }>(`/applications/prepare/${jobId}`, { method: "POST" }),
});

export const useSaveAnswers = createMutation<
  { answers: Application["answers"] },
  { id: string; answers: Array<{ questionId: string; answer: string }> }
>({
  mutationFn: ({ id, answers }) =>
    request<{ answers: Application["answers"] }>(`/applications/${id}/answers`, {
      method: "PATCH",
      body: { answers },
    }),
});

export const useSubmitApplication = createMutation<SubmitResponse, { id: string }>({
  mutationFn: ({ id }) => request<SubmitResponse>(`/applications/${id}/submit`, { method: "POST" }),
});
