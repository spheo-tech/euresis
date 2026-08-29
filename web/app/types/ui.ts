import type { ProfileDraft } from "~/schemas/profile";

export type IconName =
  | "search"
  | "clipboard"
  | "user"
  | "upload"
  | "check"
  | "chevronLeft"
  | "chevronRight"
  | "sparkle"
  | "logout"
  | "file"
  | "location"
  | "wallet"
  | "building"
  | "bell";

export type ToastTone = "success" | "error";

export interface IconItem {
  title: string;
  body: string;
  icon: IconName;
}

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
}

export interface RangeOption {
  label: string;
  value: number;
}

export interface SelectOption {
  label: string;
  value: string;
}

export interface ProfileFieldsProps {
  draft: ProfileDraft;
  onChange: <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => void;
  missingName?: boolean;
}
