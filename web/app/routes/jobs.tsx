import { useState } from "react";
import { useNavigate } from "react-router";
import { useJobFeed } from "~/api/jobs";
import { FeedSummary } from "~/components/jobs/FeedSummary";
import { JobCard } from "~/components/jobs/JobCard";
import { Button } from "~/components/ui/Button";
import { Icon } from "~/components/ui/Icon";
import { AppShell, PageHeader } from "~/components/ui/Layout";
import { NavBar } from "~/components/ui/NavBar";
import { EmptyState, ErrorScreen, LoadingScreen } from "~/components/ui/Screens";
import { ROUTES, SCORE_FILTERS } from "~/data/constants";
import { ApiError } from "~/lib/api-client";
import { cn } from "~/lib/cn";

export default function Jobs() {
  const navigate = useNavigate();
  const [minScore, setMinScore] = useState(0);

  const feed = useJobFeed({
    variables: minScore > 0 ? { minScore } : {},
  });

  if (feed.isLoading) return <LoadingScreen message="Finding your matches" />;

  if (feed.error instanceof ApiError && feed.error.status === 401) {
    navigate(ROUTES.login, { replace: true });
    return <LoadingScreen />;
  }

  if (feed.error) {
    return <ErrorScreen message="We could not load your jobs." onRetry={() => feed.refetch()} />;
  }

  const jobs = feed.data?.pages.flatMap((page) => page.jobs) ?? [];

  return (
    <>
      <AppShell>
        <PageHeader
          title="Your matches"
          subtitle="Scored against your profile and refreshed in the background."
          actions={
            <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs text-secondary">
              <span className="size-1.5 animate-pulse rounded-full bg-primary" />
              Collecting
            </span>
          }
        />

        {jobs.length > 0 && <FeedSummary jobs={jobs} />}

        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1">
          <Icon name="search" size={15} className="hidden shrink-0 text-secondary sm:block" />
          {SCORE_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setMinScore(filter.value)}
              className={cn(
                "min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
                minScore === filter.value
                  ? "border-primary bg-primary-muted text-primary"
                  : "border-border text-secondary hover:border-primary/40 hover:text-heading",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {jobs.length === 0 ? (
          <EmptyState
            title="No matches yet"
            message="We are still collecting jobs that fit your profile. This page updates itself as they arrive."
          />
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            {jobs.map((job) => (
              <li key={job.id}>
                <JobCard job={job} />
              </li>
            ))}
          </ul>
        )}

        {feed.hasNextPage && (
          <div className="mt-6 sm:flex sm:justify-center">
            <Button
              variant="secondary"
              fullWidth
              loading={feed.isFetchingNextPage}
              onClick={() => feed.fetchNextPage()}
              className="sm:w-auto sm:px-10"
            >
              Load more
            </Button>
          </div>
        )}
      </AppShell>
      <NavBar />
    </>
  );
}
