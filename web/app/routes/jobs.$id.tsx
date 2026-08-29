import { Link, useNavigate, useParams } from "react-router";
import { usePrepareApplication } from "~/api/applications";
import { useJob } from "~/api/jobs";
import { ScoreBadge } from "~/components/jobs/score-badge";
import { Button } from "~/components/ui/button";
import { Chip } from "~/components/ui/chip";
import { StickyBar } from "~/components/ui/layout";
import { ErrorScreen, LoadingScreen } from "~/components/ui/screens";
import { Section } from "~/components/ui/section";
import { useToast } from "~/components/ui/toast";
import { ROUTES } from "~/data/constants";
import { formatRelativeDate, formatSalary } from "~/lib/format";

export default function JobDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, error, refetch } = useJob({ variables: { id } });
  const prepare = usePrepareApplication();
  const { notify } = useToast();

  if (isLoading || error || !data) {
    return (
      <main className="mx-auto w-full max-w-3xl px-5 pt-6 sm:px-8 sm:pt-10">
        <Link to={ROUTES.jobs} className="inline-block text-sm text-secondary">
          ← Back to matches
        </Link>
        {isLoading ? (
          <LoadingScreen inline />
        ) : (
          <ErrorScreen
            inline
            message="We could not load this job."
            onRetry={() => refetch()}
          />
        )}
      </main>
    );
  }

  const { job, score, application } = data;
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const alreadySent = application?.status === "submitted";

  const handleApply = async () => {
    try {
      const result = await prepare.mutateAsync({ jobId: job.id });
      if (result.application.status === "skipped") {
        await refetch();
        return;
      }
      navigate(ROUTES.apply(job.id));
    } catch {
      notify("Could not prepare this application.", "error");
    }
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-28 pt-6 sm:px-8 sm:pt-10">
      <Link to={ROUTES.jobs} className="mb-4 inline-block text-sm text-secondary">
        ← Back to matches
      </Link>

      <header className="mb-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">{job.title}</h1>
            <p className="mt-0.5 text-sm text-secondary">{job.companyName}</p>
          </div>
          {score && <ScoreBadge score={score.score} label={score.label} size="lg" />}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-secondary">
          {job.isRemote ? <span>Remote</span> : job.location ? <span>{job.location}</span> : null}
          {salary && <span>{salary}</span>}
          {formatRelativeDate(job.postedAt) && <span>{formatRelativeDate(job.postedAt)}</span>}
        </div>
      </header>

      {score && score.reasons.length > 0 && (
        <section className="mb-6 rounded-2xl border border-primary/25 bg-primary-muted/40 p-4">
          <h2 className="mb-2 text-sm font-semibold text-heading">Why this matches</h2>
          <ul className="flex flex-wrap gap-1.5">
            {score.reasons.map((reason) => (
              <li key={reason} className="text-sm text-primary">
                ✓ {reason}
              </li>
            ))}
          </ul>
        </section>
      )}

      {job.skills.length > 0 && (
        <Section title="Skills" compact>
          <div className="flex flex-wrap gap-2">
            {job.skills.map((skill) => (
              <Chip key={skill} label={skill} />
            ))}
          </div>
        </Section>
      )}

      {job.description && (
        <Section title="Description" compact>
          <p className="whitespace-pre-line text-sm leading-relaxed text-secondary">
            {job.description}
          </p>
        </Section>
      )}

      <StickyBar>
        {alreadySent ? (
          <Button variant="secondary" size="lg" fullWidth disabled>
            Application sent
          </Button>
        ) : (
          <Button size="lg" fullWidth loading={prepare.isPending} onClick={handleApply}>
            Prepare application
          </Button>
        )}
      </StickyBar>
    </main>
  );
}
