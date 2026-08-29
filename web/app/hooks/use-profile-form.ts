import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect } from "react";
import { useForm, type FieldPath, type PathValue } from "react-hook-form";
import { isFresher, nearestExperienceMonths, nearestSalary, parseAmount } from "~/lib/ranges";
import type { Profile } from "~/types/profile";
import type { ProfileDraft } from "~/schemas/profile";
import { profileDraftSchema } from "~/schemas/profile";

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
  currentSalary: "",
};

export function toDraft(profile: Profile): ProfileDraft {
  return {
    fullName: profile.fullName ?? "",
    headline: profile.headline ?? "",
    phone: profile.phone ?? "",
    location: profile.location ?? "",
    totalExperienceMonths: nearestExperienceMonths(profile.totalExperienceMonths),
    skills: profile.skills,
    preferredRoles: profile.preferredRoles,
    preferredLocations: profile.preferredLocations,
    minimumSalary: nearestSalary(profile.minimumSalary),
    currentSalary: nearestSalary(profile.currentSalary),
  };
}

export function draftToUpdate(draft: ProfileDraft) {
  return {
    fullName: draft.fullName.trim() || null,
    headline: draft.headline.trim() || null,
    phone: draft.phone.trim() || null,
    location: draft.location.trim() || null,
    totalExperienceMonths: draft.totalExperienceMonths,
    skills: draft.skills,
    preferredRoles: draft.preferredRoles,
    preferredLocations: draft.preferredLocations,
    minimumSalary: parseAmount(draft.minimumSalary),
    currentSalary: isFresher(draft.totalExperienceMonths)
      ? null
      : parseAmount(draft.currentSalary),
  };
}

export function useProfileForm(profile: Profile | undefined) {
  const form = useForm<ProfileDraft>({
    resolver: zodResolver(profileDraftSchema),
    defaultValues: EMPTY_DRAFT,
    mode: "onSubmit",
  });

  const { reset, formState } = form;

  useEffect(() => {
    if (profile && !formState.isDirty) reset(toDraft(profile));
  }, [profile, reset, formState.isDirty]);

  const draft = form.watch();

  const update = useCallback(
    <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => {
      form.setValue(
        key as FieldPath<ProfileDraft>,
        value as PathValue<ProfileDraft, FieldPath<ProfileDraft>>,
        { shouldDirty: true, shouldValidate: false },
      );
      if (key === "totalExperienceMonths" && isFresher(value as number)) {
        form.setValue("currentSalary", "", { shouldDirty: true });
      }
    },
    [form],
  );

  return { form, draft, update };
}
