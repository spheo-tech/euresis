import { useState } from "react";
import { useNavigate } from "react-router";
import { useUploadResume } from "~/api/auth";
import { ResumeDropzone } from "~/components/onboarding/ResumeDropzone";
import { Button } from "~/components/ui/Button";
import { AuthShell, Steps } from "~/components/ui/Layout";
import { ONBOARDING_STEPS, ROUTES } from "~/data/constants";
import { ApiError } from "~/lib/api-client";

export default function RegisterResume() {
  const navigate = useNavigate();
  const [resume, setResume] = useState<File | null>(null);
  const [error, setError] = useState<string>();

  const upload = useUploadResume();

  const onSubmit = async () => {
    if (!resume) {
      setError("Choose your résumé to continue");
      return;
    }

    setError(undefined);
    try {
      await upload.mutateAsync({ resume });
      navigate(ROUTES.parsing);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Upload failed. Try again.");
    }
  };

  return (
    <AuthShell
      title="Add your résumé"
      subtitle="We read it once to build your profile. You review everything before it goes live."
      aside={
        <p className="max-w-xs text-sm text-secondary">
          PDF or DOCX, up to 5 MB. Nothing is shared with employers until you choose to apply.
        </p>
      }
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
