import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import {
  usePrepareApplication,
  useSaveAnswers,
  useSubmitApplication,
} from "~/api/applications";
import { useJob } from "~/api/jobs";
import { AnswerEditor } from "~/components/applications/answer-editor";
import { ApplicationSent } from "~/components/applications/application-sent";
import { Button } from "~/components/ui/button";
import { StickyBar } from "~/components/ui/layout";
import { ErrorScreen, LoadingScreen } from "~/components/ui/screens";
import { useToast } from "~/components/ui/toast";
import { ROUTES } from "~/data/constants";
import { ApiError } from "~/lib/api-client";
import type { ApplicationAnswer } from "~/types/applications";

export default function ApplyToJob() {
  const { id = "" } = useParams();
  const navigate = useNavigate();

  const job = useJob({ variables: { id } });
  const prepare = usePrepareApplication();
  const saveAnswers = useSaveAnswers();
  const submit = useSubmitApplication();
  const { notify } = useToast();

  const [answers, setAnswers] = useState<ApplicationAnswer[]>([]);
  const [applicationId, setApplicationId] = useState<string | null>(null);
  const [ineligible, setIneligible] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string>();
  const [sent, setSent] = useState<{ url: string } | null>(null);

  useEffect(() => {
    let cancelled = false;

    prepare
      .mutateAsync({ jobId: id })
      .then(({ application }) => {
        if (cancelled) return;
        setApplicationId(application.id);
        setAnswers(application.answers);
        setIneligible(application.status === "skipped" ? application.ineligibleReason : null);
        if (application.status === "submitted") setSent({ url: "" });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSubmitError(
            error instanceof ApiError ? error.message : "Could not prepare this application.",
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (job.isLoading || (prepare.isPending && answers.length === 0 && !ineligible)) {
    return <LoadingScreen message="Preparing your application" />;
  }

  if (!job.data) {
    return <ErrorScreen message="We could not load this job." onRetry={() => job.refetch()} />;
  }

  if (ineligible) {
    return (
      <ErrorScreen
        title="Not ready to apply"
        message={ineligible}
        action={
          <Button onClick={() => navigate(ROUTES.job(id))}>Back to job</Button>
        }
      />
    );
  }

  if (sent) {
    return <ApplicationSent handoffUrl={sent.url || job.data.job.applyUrl} />;
  }

  const handleSend = async () => {
    if (!applicationId) return;
    setSubmitError(undefined);

    try {
      await saveAnswers.mutateAsync({
        id: applicationId,
        answers: answers.map(({ questionId, answer }) => ({ questionId, answer })),
      });
      const result = await submit.mutateAsync({ id: applicationId });
      setSent({ url: result.handoffUrl });
      notify("Application ready to send");
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Could not send this application.";
      setSubmitError(message);
      notify(message, "error");
    }
  };

  const pending = saveAnswers.isPending || submit.isPending;

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-28 pt-6 sm:px-8 sm:pt-10">
      <Link to={ROUTES.job(id)} className="mb-4 inline-block text-sm text-secondary">
        ← Back
      </Link>

      <header className="mb-6">
        <h1 className="text-xl font-semibold">Review your application</h1>
        <p className="mt-1 text-sm text-secondary">
          {job.data.job.title} at {job.data.job.companyName}. Edit anything before sending.
        </p>
      </header>

      <div className="flex flex-col gap-4">
        {answers.map((answer, index) => (
          <AnswerEditor
            key={answer.questionId}
            answer={answer}
            onChange={(value) =>
              setAnswers((current) =>
                current.map((item, position) =>
                  position === index ? { ...item, answer: value, source: "user" } : item,
                ),
              )
            }
          />
        ))}
      </div>

      {submitError && (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {submitError}
        </p>
      )}

      <StickyBar>
        <Button size="lg" fullWidth loading={pending} onClick={handleSend}>
          Send application
        </Button>
      </StickyBar>
    </main>
  );
}
