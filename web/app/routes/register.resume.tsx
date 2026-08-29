import { useState } from "react";
import { useNavigate } from "react-router";
import { useUploadResume } from "~/api/profile";
import { ResumeDropzone } from "~/components/onboarding/resume-dropzone";
import { AuthAside } from "~/components/ui/auth-aside";
import { AuthShell } from "~/components/ui/auth-shell";
import { Button } from "~/components/ui/button";
import { Steps } from "~/components/ui/layout";
import { ONBOARDING_STEPS, ROUTES } from "~/data/constants";
import { useSubmitFeedback } from "~/hooks/use-submit-feedback";

export default function RegisterResume() {
  const navigate = useNavigate();
  const [resume, setResume] = useState<File | null>(null);
  const { submitError: error, clear, fail, reject, succeed } = useSubmitFeedback(
    "Upload failed. Try again.",
  );

  const upload = useUploadResume();

  const onSubmit = async () => {
    if (!resume) {
      reject("Choose your résumé to continue");
      return;
    }

    clear();
    try {
      await upload.mutateAsync({ resume });
      succeed("Résumé uploaded");
      navigate(ROUTES.parsing);
    } catch (cause) {
      fail(cause);
    }
  };

  return (
    <AuthShell
      title="Add your résumé"
      subtitle="We read it once to build your profile. You review everything before it goes live."
      aside={<AuthAside headline="One upload. That is the whole setup." />}
    >
      <Steps steps={ONBOARDING_STEPS} current={1} />

      <div className="flex flex-col gap-4">
        <ResumeDropzone file={resume} onSelect={setResume} error={error} />

        <Button size="lg" fullWidth loading={upload.isPending} onClick={onSubmit}>
          Continue
        </Button>

        <button
          type="button"
          onClick={() => navigate(ROUTES.manual)}
          className="min-h-11 text-sm text-secondary transition-colors hover:text-heading"
        >
          I would rather fill it in myself
        </button>
      </div>
    </AuthShell>
  );
}
