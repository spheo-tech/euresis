import { useState } from "react";
import { useNavigate } from "react-router";
import { useLogout } from "~/api/auth";
import {
  useProfile,
  useUpdatePreferences,
  useUpdateProfile,
  useUploadResume,
} from "~/api/profile";
import { PreferenceFields } from "~/components/onboarding/preference-fields";
import { ProfileFields } from "~/components/onboarding/profile-fields";
import { AutoPrepareCard } from "~/components/settings/auto-prepare-card";
import { ProfileHeader } from "~/components/settings/profile-header";
import { ResumeSection } from "~/components/settings/resume-section";
import { Button } from "~/components/ui/button";
import { AppShell, StickyBar } from "~/components/ui/layout";
import { NavBar } from "~/components/ui/nav-bar";
import { ErrorScreen, LoadingScreen } from "~/components/ui/screens";
import { useToast } from "~/components/ui/toast";
import { ROUTES } from "~/data/constants";
import { draftToUpdate, useProfileForm } from "~/hooks/use-profile-form";
import { formatExperience } from "~/lib/format";
import { Section } from "~/components/ui/section";

export default function Settings() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const { data, isLoading, error, refetch } = useProfile();
  const { form, draft, update } = useProfileForm(data?.profile);

  const updateProfile = useUpdateProfile();
  const updatePreferences = useUpdatePreferences();
  const uploadResume = useUploadResume();
  const logout = useLogout();

  const [resume, setResume] = useState<File | null>(null);

  const handleSave = form.handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync(draftToUpdate(values));
      notify("Profile saved");
      await refetch();
    } catch {
      notify("Could not save your profile", "error");
    }
  });

  const handleResumeUpload = async () => {
    if (!resume) return;
    try {
      await uploadResume.mutateAsync({ resume });
      setResume(null);
      navigate(ROUTES.parsing);
    } catch {
      notify("Could not upload that file", "error");
    }
  };

  const togglePrepare = async () => {
    if (!data) return;
    try {
      await updatePreferences.mutateAsync({
        autoPrepareEnabled: !data.profile.autoPrepareEnabled,
      });
      notify("Preference updated");
      await refetch();
    } catch {
      notify("Could not update that preference", "error");
    }
  };

  return (
    <>
      <AppShell narrow className="pb-32">
        {isLoading || error || !data ? (
          isLoading ? (
            <LoadingScreen inline message="Loading your profile" />
          ) : (
            <ErrorScreen
              inline
              message="We could not load your profile."
              onRetry={() => refetch()}
            />
          )
        ) : (
          <>
            <ProfileHeader
              name={data.profile.fullName}
              email={data.profile.email}
              experience={formatExperience(data.profile.totalExperienceMonths)}
              skills={draft.skills.length}
            />

            <AutoPrepareCard
              enabled={data.profile.autoPrepareEnabled}
              pending={updatePreferences.isPending}
              onToggle={togglePrepare}
            />

            <Section title="About you">
              <ProfileFields
                draft={draft}
                onChange={update}
                missingName={Boolean(form.formState.errors.fullName)}
              />
            </Section>

            <Section title="What you are looking for">
              <PreferenceFields draft={draft} onChange={update} />
            </Section>

            <ResumeSection
              filename={data.resume?.filename}
              file={resume}
              pending={uploadResume.isPending}
              onSelect={setResume}
              onUpload={handleResumeUpload}
            />

            <Button
              variant="ghost"
              fullWidth
              onClick={() => logout.mutateAsync().then(() => navigate(ROUTES.login))}
            >
              Sign out
            </Button>

            <StickyBar withNav>
              <Button size="lg" fullWidth loading={updateProfile.isPending} onClick={handleSave}>
                Save changes
              </Button>
            </StickyBar>
          </>
        )}
      </AppShell>
      <NavBar />
    </>
  );
}
