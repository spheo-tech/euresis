import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useParseStatus } from "~/api/profile";
import { Button } from "~/components/ui/Button";
import { ParseProgress } from "~/components/onboarding/ParseProgress";
import { ErrorScreen } from "~/components/ui/Screens";
import { ROUTES } from "~/data/constants";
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
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-5 text-center">
        <span className="text-3xl" aria-hidden>
          📄
        </span>
        <h1 className="text-xl font-semibold">We could not read that file</h1>
        <p className="text-sm text-secondary">
          {data.error ?? "This may be a scanned or image-only résumé."}
        </p>
        <div className="mt-2 flex flex-col gap-2">
          <Button size="lg" fullWidth onClick={() => navigate(ROUTES.manual)}>
            Enter details manually
          </Button>
          <Button variant="secondary" size="lg" fullWidth onClick={() => navigate(ROUTES.settings)}>
            Upload a different file
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <h1 className="text-xl font-semibold">Reading your résumé</h1>
      <p className="mt-1.5 text-sm text-secondary">
        This usually takes under a minute. You can leave this page and come back.
      </p>
      <ParseProgress stage={isLoading ? "pending" : (data?.stage ?? "pending")} />
    </main>
  );
}
