import type { ProfileStage } from "~/types/profile";

export interface AuthSession {
  userId: string;
  profileStatus: ProfileStage;
}

export interface ResumeUploadResponse {
  resumeId: string;
  profileStatus: ProfileStage;
}

export interface OkResponse {
  ok: boolean;
}
