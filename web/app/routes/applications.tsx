import { Link } from "react-router";
import { useApplications } from "~/api/applications";
import { AppShell, PageHeader } from "~/components/ui/layout";
import { NavBar } from "~/components/ui/nav-bar";
import { EmptyState, ErrorScreen, LoadingScreen } from "~/components/ui/screens";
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

  const applications = data?.applications ?? [];

  return (
    <>
      <AppShell>
        <PageHeader
          title="Applications"
          subtitle="Everything prepared or sent on your behalf."
        />

        {isLoading ? (
          <LoadingScreen inline message="Loading your applications" />
        ) : error ? (
          <ErrorScreen
            inline
            message="We could not load your applications."
            onRetry={() => refetch()}
          />
        ) : applications.length === 0 ? (
          <EmptyState
            title="Nothing yet"
            message="Applications you prepare will appear here."
          />
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            {applications.map((application) => (
              <li key={application.id}>
                <Link
                  to={ROUTES.job(application.jobId)}
                  className="surface-card group block h-full rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-medium text-heading transition-colors group-hover:text-primary">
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
      </AppShell>
      <NavBar />
    </>
  );
}
