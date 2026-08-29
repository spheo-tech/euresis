import { createMutation, createQuery } from "react-query-kit";
import { request } from "~/lib/api-client";
import type { OkResponse, ResumeUploadResponse } from "~/types/auth";
import type {
  ParseStatus,
  ProfilePreferences,
  ProfileResponse,
  ProfileUpdate,
} from "~/types/profile";

const POLL_INTERVAL_MS = 1000;

export const useParseStatus = createQuery<ParseStatus>({
  queryKey: ["profile", "parse-status"],
  fetcher: () => request<ParseStatus>("/profile/parse-status"),
  refetchInterval: (query) => (query.state.data?.terminal ? false : POLL_INTERVAL_MS),
});

export const useProfile = createQuery<ProfileResponse>({
  queryKey: ["profile"],
  fetcher: () => request<ProfileResponse>("/profile"),
});

export const useUpdateProfile = createMutation<OkResponse, ProfileUpdate>({
  mutationFn: (body) => request<OkResponse>("/profile", { method: "PATCH", body }),
});

export const useConfirmProfile = createMutation<OkResponse, void>({
  mutationFn: () => request<OkResponse>("/profile/confirm", { method: "POST" }),
});

export const useUpdatePreferences = createMutation<OkResponse, Partial<ProfilePreferences>>({
  mutationFn: (body) => request<OkResponse>("/profile/preferences", { method: "PATCH", body }),
});

export const useUploadResume = createMutation<ResumeUploadResponse, { resume: File }>({
  mutationFn: ({ resume }) => {
    const form = new FormData();
    form.set("resume", resume);
    return request<ResumeUploadResponse>("/profile/resume", { method: "POST", body: form });
  },
});
