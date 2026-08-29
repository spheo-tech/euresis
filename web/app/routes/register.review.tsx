import { useProfile } from "~/api/profile";
import { EducationList, ExperienceList } from "~/components/onboarding/experience-list";
import { PreferenceFields } from "~/components/onboarding/preference-fields";
import { ProfileFields } from "~/components/onboarding/profile-fields";
import { Button } from "~/components/ui/button";
import { StickyBar } from "~/components/ui/layout";
import { ErrorScreen, LoadingScreen } from "~/components/ui/screens";
import { Section } from "~/components/ui/section";
import { useConfirmProfileFlow } from "~/hooks/use-confirm-profile";
import { useProfileForm } from "~/hooks/use-profile-form";

export default function RegisterReview() {
  const { data, isLoading, error, refetch } = useProfile();
  const { form, draft, update } = useProfileForm(data?.profile);
  const { submit, pending } = useConfirmProfileFlow();

  if (isLoading) return <LoadingScreen message="Loading your profile" />;
  if (error || !data) {
    return <ErrorScreen message="We could not load your profile." onRetry={() => refetch()} />;
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8 pb-28 sm:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">Check what we found</h1>
        <p className="mt-1.5 text-sm text-secondary">
          We read this from your résumé. Fix anything that is wrong before continuing.
        </p>
      </header>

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

      <Section title="Experience">
        <ExperienceList items={data.profile.experiences} />
      </Section>

      {data.profile.educations.length > 0 && (
        <Section title="Education">
          <EducationList items={data.profile.educations} />
        </Section>
      )}

      <StickyBar>
        <Button size="lg" fullWidth loading={pending} onClick={form.handleSubmit(submit)}>
          Confirm and find jobs
        </Button>
      </StickyBar>
    </main>
  );
}
