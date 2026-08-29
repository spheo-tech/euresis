import type { ProfileDraft } from "~/types/profile-schema";

export type { ProfileDraft };

export interface ProfileFieldsProps {
  draft: ProfileDraft;
  onChange: <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => void;
  missingName?: boolean;
}
