import { useState } from "react";
import { useNavigate } from "react-router";
import { useConfirmProfile, useProfile, useUpdateProfile } from "~/api/profile";
import { PreferenceFields, ProfileFields } from "~/components/onboarding/ProfileFields";
import { Button } from "~/components/ui/Button";
import { StickyBar } from "~/components/ui/Layout";
import { LoadingScreen } from "~/components/ui/Screens";
import { ROUTES } from "~/data/constants";
import { draftToUpdate, useProfileDraft } from "~/hooks/useProfileDraft";

export default function RegisterManual() {
  const navigate = useNavigate();
  const { data, isLoading } = useProfile();
  const { draft, update } = useProfileDraft(data?.profile);

  const updateProfile = useUpdateProfile();
  const confirmProfile = useConfirmProfile();
  const [missingName, setMissingName] = useState(false);
  const [submitError, setSubmitError] = useState<string>();

  if (isLoading) return <LoadingScreen />;

  const handleSave = async () => {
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
    <main className="mx-auto w-full max-w-3xl px-5 py-8 pb-28 sm:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">Tell us about yourself</h1>
        <p className="mt-1.5 text-sm text-secondary">
          We could not read your résumé automatically, so fill this in once and we will take it from
          here.
        </p>
      </header>

      <section className="mb-8">
        <ProfileFields draft={draft} onChange={update} missingName={missingName} />
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-secondary">
          What you are looking for
        </h2>
        <PreferenceFields draft={draft} onChange={update} />
      </section>

      {submitError && (
        <p className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {submitError}
        </p>
      )}

      <StickyBar>
        <Button size="lg" fullWidth loading={pending} onClick={handleSave}>
          Save and find jobs
        </Button>
      </StickyBar>
    </main>
  );
}
