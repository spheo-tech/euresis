import { useNavigate } from "react-router";
import { Button } from "~/components/ui/Button";
import { ROUTES } from "~/data/constants";

export function ApplicationSent({ handoffUrl }: { handoffUrl: string }) {
  const navigate = useNavigate();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-5 text-center">
      <span className="text-4xl" aria-hidden>
        ✅
      </span>
      <h1 className="text-xl font-semibold">Application ready to send</h1>
      <p className="text-sm text-secondary">
        Your answers are prepared. Finish on the employer's page — everything is ready to paste.
      </p>
      <div className="mt-2 flex flex-col gap-2">
        <a
          href={handoffUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-13 w-full items-center justify-center rounded-xl bg-primary px-6 text-base font-medium text-on-primary"
        >
          Open application page
        </a>
        <Button variant="secondary" size="lg" fullWidth onClick={() => navigate(ROUTES.jobs)}>
          Back to matches
        </Button>
      </div>
    </main>
  );
}
