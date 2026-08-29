export interface Link {
  label: string;
  url: string;
}

export interface Experience {
  id: string;
  organisation: string;
  title: string;
  location: string | null;
  startedOn: string | null;
  endedOn: string | null;
  isCurrent: boolean;
  summary: string | null;
  source: "parsed" | "user";
}

export interface Education {
  id: string;
  institution: string;
  qualification: string | null;
  fieldOfStudy: string | null;
  startedOn: string | null;
  endedOn: string | null;
  source: "parsed" | "user";
}

export type ProfileStage =
  | "pending"
  | "extracting"
  | "structuring"
  | "ready"
  | "confirmed"
  | "failed";

export interface Profile {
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
  skills: string[];
  experiences: Experience[];
  educations: Education[];
}

export interface ResumeSummary {
  id: string;
  filename: string;
  parseStatus: string;
}

export interface ProfileResponse {
  profile: Profile;
  resume: ResumeSummary | null;
}

export interface ParseStatus {
  stage: ProfileStage;
  message: string;
  terminal: boolean;
  error: string | null;
}

export type ProfilePreferences = Pick<Profile, "autoPrepareEnabled" | "autoPrepareThreshold">;

export type ExperienceInput = Omit<Experience, "id" | "source">;
export type EducationInput = Omit<Education, "id" | "source">;

export type ProfileUpdate = Partial<
  Pick<
    Profile,
    | "fullName"
    | "headline"
    | "phone"
    | "location"
    | "totalExperienceMonths"
    | "links"
    | "skills"
    | "preferredRoles"
    | "preferredLocations"
    | "minimumSalary"
    | "currentSalary"
  > & {
    experiences: ExperienceInput[];
    educations: EducationInput[];
  }
>;
