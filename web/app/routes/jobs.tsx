import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useJobFeed } from "~/api/jobs";
import { FeedSummary } from "~/components/jobs/feed-summary";
import { JobCard } from "~/components/jobs/job-card";
import { ScoreFilters } from "~/components/jobs/score-filters";
import { Button } from "~/components/ui/button";
import { AppShell, PageHeader } from "~/components/ui/layout";
import { NavBar } from "~/components/ui/nav-bar";
import { EmptyState, ErrorScreen, JobCardSkeleton } from "~/components/ui/screens";
import { ROUTES } from "~/data/constants";
import { ApiError } from "~/lib/api-client";
import { cn } from "~/lib/cn";

export default function Jobs() {
  const navigate = useNavigate();
  const [minScore, setMinScore] = useState(0);

  const feed = useJobFeed({
    variables: minScore > 0 ? { minScore } : {},
  });

  const unauthorized = feed.error instanceof ApiError && feed.error.status === 401;

  useEffect(() => {
    if (unauthorized) navigate(ROUTES.login, { replace: true });
  }, [unauthorized, navigate]);

  const jobs = feed.data?.pages.flatMap((page) => page.jobs) ?? [];
  const showSkeletons = feed.isPending && jobs.length === 0;

  return (
    <>
      <AppShell>
        <PageHeader
          title="Your matches"
          subtitle="Scored against your profile and refreshed in the background."
          actions={
            <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs text-secondary">
              <span className="size-1.5 animate-pulse rounded-full bg-primary" />
              {feed.isFetching ? "Updating" : "Collecting"}
            </span>
          }
        />

        {!showSkeletons && jobs.length > 0 && <FeedSummary jobs={jobs} />}

        <ScoreFilters value={minScore} onChange={setMinScore} />

        <div className={cn("transition-opacity", feed.isPlaceholderData && "opacity-50")}>
          {showSkeletons ? (
            <ul className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <li key={index}>
                  <JobCardSkeleton />
                </li>
              ))}
            </ul>
          ) : feed.error && !unauthorized ? (
            <ErrorScreen
              inline
              message="We could not load your jobs."
              onRetry={() => feed.refetch()}
            />
          ) : jobs.length === 0 ? (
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
        </div>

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
