import { Icon } from "~/components/ui/Icon";
import { PREVIEW_JOBS } from "~/data/marketing";

export function HeroPreview() {
  return (
    <div className="relative mt-14 lg:mt-0">
      <div
        aria-hidden
        className="absolute -inset-6 rounded-[2rem] bg-primary/8 blur-3xl"
      />

      <div className="surface-card surface-glow relative rounded-3xl p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between px-1">
          <span className="text-sm font-medium text-heading">Your matches</span>
          <span className="inline-flex items-center gap-1.5 text-xs text-primary">
            <span className="size-1.5 animate-pulse rounded-full bg-primary" />
            live
          </span>
        </div>

        <ul className="flex flex-col gap-2.5">
          {PREVIEW_JOBS.map((job) => (
            <li
              key={job.title}
              className="rounded-2xl border border-border bg-background/60 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-heading">{job.title}</p>
                  <p className="truncate text-xs text-secondary">{job.company}</p>
                </div>
                <span
                  className={
                    job.score >= 90
                      ? "shrink-0 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-on-primary"
                      : "shrink-0 rounded-full bg-primary-muted px-2.5 py-1 text-xs font-semibold text-primary"
                  }
                >
                  {job.score}%
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {job.reasons.map((reason) => (
                  <span
                    key={reason}
                    className="inline-flex items-center gap-1 rounded-full bg-primary-muted px-2 py-0.5 text-[11px] text-primary"
                  >
                    <Icon name="check" size={11} />
                    {reason}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-primary/25 bg-primary-muted/60 px-4 py-3">
          <Icon name="sparkle" size={16} className="shrink-0 text-primary" />
          <p className="text-xs text-secondary">
            <span className="font-medium text-heading">3 applications</span> drafted and waiting for
            your review
          </p>
        </div>
      </div>
    </div>
  );
}
