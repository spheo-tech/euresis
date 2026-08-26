import { Link } from "react-router";
import { useApplications } from "~/api/applications";
import { NavBar } from "~/components/ui/NavBar";
import { EmptyState, ErrorScreen, LoadingScreen } from "~/components/ui/Screens";
import { APPLICATION_STATUS_LABELS, ROUTES } from "~/data/constants";
import { cn } from "~/lib/cn";
import { formatRelativeDate } from "~/lib/format";

const STATUS_TONE: Record<string, string> = {
  submitted: "text-primary",
  ready: "text-heading",
  preparing: "text-secondary",
  failed: "text-danger",
  skipped: "text-secondary",
};

export default function Applications() {
  const { data, isLoading, error, refetch } = useApplications();

  if (isLoading) return <LoadingScreen />;
  if (error) {
    return <ErrorScreen message="We could not load your applications." onRetry={() => refetch()} />;
  }

  const applications = data?.applications ?? [];

  return (
    <>
      <main className="mx-auto w-full max-w-3xl px-5 pb-24 pt-6 sm:pt-20">
        <header className="mb-5">
          <h1 className="text-2xl font-semibold">Applications</h1>
          <p className="mt-1 text-sm text-secondary">
            Everything prepared or sent on your behalf.
          </p>
        </header>

        {applications.length === 0 ? (
          <EmptyState
            title="Nothing yet"
            message="Applications you prepare will appear here."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {applications.map((application) => (
              <li key={application.id}>
                <Link
                  to={ROUTES.job(application.jobId)}
                  className="block rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-medium text-heading">
                        {application.title}
                      </h2>
                      <p className="truncate text-sm text-secondary">{application.companyName}</p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 text-xs font-medium",
                        STATUS_TONE[application.status] ?? "text-secondary",
                      )}
                    >
                      {APPLICATION_STATUS_LABELS[application.status] ?? application.status}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-3 text-xs text-secondary">
                    {application.score !== null && <span>{application.score}% match</span>}
                    {application.submittedAt && (
                      <span>Sent {formatRelativeDate(application.submittedAt)}</span>
                    )}
                    {application.ineligibleReason && <span>{application.ineligibleReason}</span>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <NavBar />
    </>
  );
}
