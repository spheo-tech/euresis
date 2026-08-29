import { createMutation, createQuery } from "react-query-kit";
import { request } from "~/lib/api-client";
import type { ParseStatus, ProfileResponse } from "~/types/api";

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

export interface ProfileUpdate {
  fullName?: string | null;
  headline?: string | null;
  phone?: string | null;
  location?: string | null;
  totalExperienceMonths?: number;
  links?: Array<{ label: string; url: string }>;
  skills?: string[];
  preferredRoles?: string[];
  preferredLocations?: string[];
  minimumSalary?: number | null;
  currentSalary?: number | null;
  experiences?: Array<{
    organisation: string;
    title: string;
    location?: string | null;
    startedOn?: string | null;
    endedOn?: string | null;
    isCurrent: boolean;
    summary?: string | null;
  }>;
  educations?: Array<{
    institution: string;
    qualification?: string | null;
    fieldOfStudy?: string | null;
    startedOn?: string | null;
    endedOn?: string | null;
  }>;
}

export const useUpdateProfile = createMutation<{ ok: boolean }, ProfileUpdate>({
  mutationFn: (body) => request<{ ok: boolean }>("/profile", { method: "PATCH", body }),
});

export const useConfirmProfile = createMutation<{ ok: boolean }, void>({
  mutationFn: () => request<{ ok: boolean }>("/profile/confirm", { method: "POST" }),
});

export const useUpdatePreferences = createMutation<
  { ok: boolean },
  { autoPrepareEnabled?: boolean; autoPrepareThreshold?: number }
>({
  mutationFn: (body) => request<{ ok: boolean }>("/profile/preferences", { method: "PATCH", body }),
});

export const useUploadResume = createMutation<{ resumeId: string }, { resume: File }>({
  mutationFn: ({ resume }) => {
    const form = new FormData();
    form.set("resume", resume);
    return request<{ resumeId: string }>("/profile/resume", { method: "POST", body: form });
  },
});
