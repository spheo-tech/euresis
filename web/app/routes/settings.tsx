import { useState } from "react";
import { useNavigate } from "react-router";
import { useLogout } from "~/api/auth";
import {
  useProfile,
  useUpdatePreferences,
  useUpdateProfile,
  useUploadResume,
} from "~/api/profile";
import { PreferenceFields, ProfileFields } from "~/components/onboarding/ProfileFields";
import { ResumeDropzone } from "~/components/onboarding/ResumeDropzone";
import { Button } from "~/components/ui/Button";
import { ProfileHeader } from "~/components/settings/ProfileHeader";
import { AppShell, Card, StickyBar } from "~/components/ui/Layout";
import { NavBar } from "~/components/ui/NavBar";
import { ErrorScreen, LoadingScreen } from "~/components/ui/Screens";
import { ROUTES } from "~/data/constants";
import { draftToUpdate, useProfileDraft } from "~/hooks/useProfileDraft";
import { formatExperience } from "~/lib/format";

export default function Settings() {
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useProfile();
  const { draft, update } = useProfileDraft(data?.profile);

  const updateProfile = useUpdateProfile();
  const updatePreferences = useUpdatePreferences();
  const uploadResume = useUploadResume();
  const logout = useLogout();

  const [resume, setResume] = useState<File | null>(null);
  const [saved, setSaved] = useState(false);

  if (isLoading || error || !data) {
    return (
      <>
        <AppShell narrow>
          {isLoading ? (
            <LoadingScreen inline message="Loading your profile" />
          ) : (
            <ErrorScreen
              inline
              message="We could not load your profile."
              onRetry={() => refetch()}
            />
          )}
        </AppShell>
        <NavBar />
      </>
    );
  }

  const profile = data.profile;

  const handleSave = async () => {
    await updateProfile.mutateAsync(draftToUpdate(draft));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    await refetch();
  };

  const handleResumeUpload = async () => {
    if (!resume) return;
    await uploadResume.mutateAsync({ resume });
    setResume(null);
    navigate(ROUTES.parsing);
  };

  const togglePrepare = async () => {
    await updatePreferences.mutateAsync({ autoPrepareEnabled: !profile.autoPrepareEnabled });
    await refetch();
  };

  return (
    <>
      <AppShell narrow className="pb-32">
        <ProfileHeader
          name={profile.fullName}
          email={profile.email}
          experience={formatExperience(profile.totalExperienceMonths)}
          skills={draft.skills.length}
        />

        <Card className="mb-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-medium text-heading">Prepare applications ahead of time</h2>
              <p className="mt-1 text-xs text-secondary">
                We draft answers for strong matches before you open them. You still send each one
                yourself.
              </p>
            </div>
            <Button
              variant={profile.autoPrepareEnabled ? "primary" : "secondary"}
              onClick={togglePrepare}
              loading={updatePreferences.isPending}
            >
              {profile.autoPrepareEnabled ? "On" : "Off"}
            </Button>
          </div>
        </Card>

        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-secondary">
            About you
          </h2>
          <ProfileFields draft={draft} onChange={update} />
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-secondary">
            What you are looking for
          </h2>
          <PreferenceFields draft={draft} onChange={update} />
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-secondary">
            Résumé
          </h2>
          {data.resume && (
            <p className="mb-3 text-sm text-secondary">Current: {data.resume.filename}</p>
          )}
          <ResumeDropzone file={resume} onSelect={setResume} />
          {resume && (
            <Button
              className="mt-3"
              fullWidth
              loading={uploadResume.isPending}
              onClick={handleResumeUpload}
            >
              Replace and re-read
            </Button>
          )}
        </section>

        <Button variant="ghost" fullWidth onClick={() => logout.mutateAsync().then(() => navigate(ROUTES.login))}>
          Sign out
        </Button>

        <StickyBar withNav>
            <Button size="lg" fullWidth loading={updateProfile.isPending} onClick={handleSave}>
              {saved ? "Saved" : "Save changes"}
            </Button>
        </StickyBar>
      </AppShell>
      <NavBar />
    </>
  );
}
