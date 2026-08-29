import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useParseStatus } from "~/api/profile";
import { AuthAside } from "~/components/ui/auth-aside";
import { Button } from "~/components/ui/button";
import { Icon } from "~/components/ui/icon";
import { AuthShell } from "~/components/ui/auth-shell";
import { Steps } from "~/components/ui/layout";
import { ParseProgress } from "~/components/onboarding/parse-progress";
import { ErrorScreen } from "~/components/ui/screens";
import { ONBOARDING_STEPS, ROUTES } from "~/data/constants";
import { ApiError } from "~/lib/api-client";

export default function RegisterParsing() {
  const navigate = useNavigate();
  const { data, error, isLoading } = useParseStatus();

  useEffect(() => {
    if (data?.stage === "ready") navigate(ROUTES.review, { replace: true });
    if (data?.stage === "confirmed") navigate(ROUTES.jobs, { replace: true });
  }, [data?.stage, navigate]);

  if (error instanceof ApiError && error.status === 401) {
    return (
      <ErrorScreen
        title="Please sign in"
        message="Your session has expired."
        action={<Button onClick={() => navigate(ROUTES.login)}>Sign in</Button>}
      />
    );
  }

  if (data?.stage === "failed") {
    return (
      <AuthShell
        title="We could not read that file"
        subtitle={data.error ?? "This may be a scanned or image-only résumé."}
      >
        <span className="mb-6 flex size-12 items-center justify-center rounded-xl bg-danger/10 text-danger">
          <Icon name="file" size={24} />
        </span>
        <div className="flex flex-col gap-3">
          <Button size="lg" fullWidth onClick={() => navigate(ROUTES.manual)}>
            Enter details manually
          </Button>
          <Button variant="secondary" size="lg" fullWidth onClick={() => navigate(ROUTES.resume)}>
            Upload a different file
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Reading your résumé"
      subtitle="This usually takes under a minute. You can leave this page and come back."
      aside={<AuthAside headline="Reading your experience now." />}
    >
      <Steps steps={ONBOARDING_STEPS} current={1} />
      <ParseProgress stage={isLoading ? "pending" : (data?.stage ?? "pending")} />
    </AuthShell>
  );
}
