import { useEffect, useState } from "react";
import type { Profile } from "~/types/api";

export interface ProfileDraft {
  fullName: string;
  headline: string;
  phone: string;
  location: string;
  totalExperienceMonths: number;
  skills: string[];
  preferredRoles: string[];
  preferredLocations: string[];
  minimumSalary: string;
}

export const EMPTY_DRAFT: ProfileDraft = {
  fullName: "",
  headline: "",
  phone: "",
  location: "",
  totalExperienceMonths: 0,
  skills: [],
  preferredRoles: [],
  preferredLocations: [],
  minimumSalary: "",
};

export function toDraft(profile: Profile): ProfileDraft {
  return {
    fullName: profile.fullName ?? "",
    headline: profile.headline ?? "",
    phone: profile.phone ?? "",
    location: profile.location ?? "",
    totalExperienceMonths: profile.totalExperienceMonths,
    skills: profile.skills,
    preferredRoles: profile.preferredRoles,
    preferredLocations: profile.preferredLocations,
    minimumSalary: profile.minimumSalary ? String(profile.minimumSalary) : "",
  };
}

export function draftToUpdate(draft: ProfileDraft) {
  const salary = Number(draft.minimumSalary.replace(/[^\d]/g, ""));

  return {
    fullName: draft.fullName.trim() || null,
    headline: draft.headline.trim() || null,
    phone: draft.phone.trim() || null,
    location: draft.location.trim() || null,
    totalExperienceMonths: draft.totalExperienceMonths,
    skills: draft.skills,
    preferredRoles: draft.preferredRoles,
    preferredLocations: draft.preferredLocations,
    minimumSalary: Number.isFinite(salary) && salary > 0 ? salary : null,
  };
}

export function useProfileDraft(profile: Profile | undefined) {
  const [draft, setDraft] = useState<ProfileDraft>(EMPTY_DRAFT);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (profile && !hydrated) {
      setDraft(toDraft(profile));
      setHydrated(true);
    }
  }, [profile, hydrated]);

  const update = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  return { draft, update, setDraft };
}
