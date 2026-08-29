export interface Link {
  label: string;
  url: string;
}

export type ProfileStage =
  | "pending"
  | "extracting"
  | "structuring"
  | "ready"
  | "confirmed"
  | "failed";

export interface User {
  id: string;
  email: string;
  fullName: string | null;
  headline: string | null;
  phone: string | null;
  location: string | null;
  totalExperienceMonths: number;
  links: Link[];
  preferredRoles: string[];
  preferredLocations: string[];
  minimumSalary: number | null;
  currentSalary: number | null;
  profileStatus: ProfileStage;
  profileConfirmedAt: string | null;
  autoPrepareEnabled: boolean;
  autoPrepareThreshold: number;
  createdAt: string;
}

export type ProfileFields = Partial<
  Pick<
    User,
    | "fullName"
    | "headline"
    | "phone"
    | "location"
    | "totalExperienceMonths"
    | "links"
    | "preferredRoles"
    | "preferredLocations"
    | "minimumSalary"
    | "currentSalary"
  >
>;

export type ProfilePreferences = Partial<
  Pick<User, "autoPrepareEnabled" | "autoPrepareThreshold">
>;

export type SourceKind = "parsed" | "user";

export interface Experience {
  id: string;
  organisation: string;
  title: string;
  location: string | null;
  startedOn: string | null;
  endedOn: string | null;
  isCurrent: boolean;
  summary: string | null;
  source: SourceKind;
}

export interface Education {
  id: string;
  institution: string;
  qualification: string | null;
  fieldOfStudy: string | null;
  startedOn: string | null;
  endedOn: string | null;
  source: SourceKind;
}

export interface UserCredentials {
  id: string;
  passwordHash: string;
  profileStatus: ProfileStage;
}
