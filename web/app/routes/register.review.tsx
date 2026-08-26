import { useState } from "react";
import { useNavigate } from "react-router";
import { useConfirmProfile, useProfile, useUpdateProfile } from "~/api/profile";
import { EducationList, ExperienceList } from "~/components/onboarding/ExperienceList";
import { PreferenceFields, ProfileFields } from "~/components/onboarding/ProfileFields";
import { Button } from "~/components/ui/Button";
import { ErrorScreen, LoadingScreen } from "~/components/ui/Screens";
import { ROUTES } from "~/data/constants";
import { draftToUpdate, useProfileDraft } from "~/hooks/useProfileDraft";

export default function RegisterReview() {
  const navigate = useNavigate();
  const { data, isLoading, error, refetch } = useProfile();
  const { draft, update } = useProfileDraft(data?.profile);

  const updateProfile = useUpdateProfile();
  const confirmProfile = useConfirmProfile();
  const [missingName, setMissingName] = useState(false);
  const [submitError, setSubmitError] = useState<string>();

  if (isLoading) return <LoadingScreen message="Loading your profile" />;
  if (error || !data) {
    return <ErrorScreen message="We could not load your profile." onRetry={() => refetch()} />;
  }

  const handleConfirm = async () => {
    if (!draft.fullName.trim()) {
      setMissingName(true);
      return;
    }

    setMissingName(false);
    setSubmitError(undefined);

    try {
      await updateProfile.mutateAsync(draftToUpdate(draft));
      await confirmProfile.mutateAsync();
      navigate(ROUTES.jobs, { replace: true });
    } catch {
      setSubmitError("Could not save your profile. Try again.");
    }
  };

  const pending = updateProfile.isPending || confirmProfile.isPending;

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-8 pb-28">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">Check what we found</h1>
        <p className="mt-1.5 text-sm text-secondary">
          We read this from your résumé. Fix anything that is wrong before continuing.
        </p>
      </header>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-secondary">About you</h2>
        <ProfileFields draft={draft} onChange={update} missingName={missingName} />
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-secondary">
          What you are looking for
        </h2>
        <PreferenceFields draft={draft} onChange={update} />
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-secondary">Experience</h2>
        <ExperienceList items={data.profile.experiences} />
      </section>

      {data.profile.educations.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-secondary">
            Education
          </h2>
          <EducationList items={data.profile.educations} />
        </section>
      )}

      {submitError && (
        <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {submitError}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 px-5 py-4 backdrop-blur">
        <div className="mx-auto max-w-2xl">
          <Button size="lg" fullWidth loading={pending} onClick={handleConfirm}>
            Confirm and find jobs
          </Button>
        </div>
      </div>
    </main>
  );
}
