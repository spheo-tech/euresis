import { createMutation, createQuery } from "react-query-kit";
import { request } from "~/lib/api-client";
import type {
  ApplicationDetailResponse,
  ApplicationListResponse,
  PrepareApplicationResponse,
  SaveAnswersResponse,
  SaveAnswersVariables,
  SubmitResponse,
} from "~/types/applications";

export const useApplications = createQuery<ApplicationListResponse, { status?: string } | void>({
  queryKey: ["applications"],
  fetcher: (variables, { signal }) => {
    const status = variables && "status" in variables ? variables.status : undefined;
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    return request<ApplicationListResponse>(`/applications${query}`, { signal });
  },
});

export const useApplication = createQuery<ApplicationDetailResponse, { id: string }>({
  queryKey: ["applications", "detail"],
  fetcher: ({ id }, { signal }) =>
    request<ApplicationDetailResponse>(`/applications/${id}`, { signal }),
});

export const usePrepareApplication = createMutation<
  PrepareApplicationResponse,
  { jobId: string }
>({
  mutationFn: ({ jobId }) =>
    request<PrepareApplicationResponse>(`/applications/prepare/${jobId}`, { method: "POST" }),
});

export const useSaveAnswers = createMutation<SaveAnswersResponse, SaveAnswersVariables>({
  mutationFn: ({ id, answers }) =>
    request<SaveAnswersResponse>(`/applications/${id}/answers`, {
      method: "PATCH",
      body: { answers },
    }),
});

export const useSubmitApplication = createMutation<SubmitResponse, { id: string }>({
  mutationFn: ({ id }) => request<SubmitResponse>(`/applications/${id}/submit`, { method: "POST" }),
});
