import { useProfile } from "~/api/profile";
import { PreferenceFields } from "~/components/onboarding/preference-fields";
import { ProfileFields } from "~/components/onboarding/profile-fields";
import { Button } from "~/components/ui/button";
import { StickyBar } from "~/components/ui/layout";
import { LoadingScreen } from "~/components/ui/screens";
import { Section } from "~/components/ui/section";
import { useConfirmProfileFlow } from "~/hooks/use-confirm-profile";
import { useProfileForm } from "~/hooks/use-profile-form";

export default function RegisterManual() {
  const { data, isLoading } = useProfile();
  const { form, draft, update } = useProfileForm(data?.profile);
  const { submit, pending } = useConfirmProfileFlow();

  if (isLoading) return <LoadingScreen />;

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8 pb-28 sm:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">Tell us about yourself</h1>
        <p className="mt-1.5 text-sm text-secondary">
          We could not read your résumé automatically, so fill this in once and we will take it
          from here.
        </p>
      </header>

      <section className="mb-8">
        <ProfileFields
          draft={draft}
          onChange={update}
          missingName={Boolean(form.formState.errors.fullName)}
        />
      </section>

      <Section title="What you are looking for">
        <PreferenceFields draft={draft} onChange={update} />
      </Section>

      <StickyBar>
        <Button size="lg" fullWidth loading={pending} onClick={form.handleSubmit(submit)}>
          Save and find jobs
        </Button>
      </StickyBar>
    </main>
  );
}
