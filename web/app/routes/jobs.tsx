import { useState } from "react";
import { useNavigate } from "react-router";
import { useJobFeed } from "~/api/jobs";
import { JobCard } from "~/components/jobs/JobCard";
import { Button } from "~/components/ui/Button";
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
      <main className="mx-auto w-full max-w-3xl px-5 pb-24 pt-6 sm:pt-20">
        <header className="mb-5">
          <h1 className="text-2xl font-semibold">Your matches</h1>
          <p className="mt-1 text-sm text-secondary">
            Scored against your profile and refreshed in the background.
          </p>
        </header>

        <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
          {SCORE_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setMinScore(filter.value)}
              className={cn(
                "min-h-9 shrink-0 rounded-full border px-4 text-sm transition-colors",
                minScore === filter.value
                  ? "border-primary bg-primary-muted text-primary"
                  : "border-border text-secondary",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {jobs.length === 0 ? (
          <EmptyState
            title="No matches yet"
            message="We are still collecting jobs that fit your profile. Check back shortly."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {jobs.map((job) => (
              <li key={job.id}>
                <JobCard job={job} />
              </li>
            ))}
          </ul>
        )}

        {feed.hasNextPage && (
          <div className="mt-5">
            <Button
              variant="secondary"
              fullWidth
              loading={feed.isFetchingNextPage}
              onClick={() => feed.fetchNextPage()}
            >
              Load more
            </Button>
          </div>
        )}
      </main>
      <NavBar />
    </>
  );
}
