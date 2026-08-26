import { Link } from "react-router";
import { ROUTES } from "~/data/constants";
import { formatRelativeDate, formatSalary } from "~/lib/format";
import type { JobListItem } from "~/types/api";
import { ScoreBadge } from "./ScoreBadge";

export function JobCard({ job }: { job: JobListItem }) {
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const posted = formatRelativeDate(job.postedAt);

  return (
    <Link
      to={ROUTES.job(job.id)}
      className="block rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-primary/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-medium text-heading">{job.title}</h3>
          <p className="truncate text-sm text-secondary">{job.companyName}</p>
        </div>
        <ScoreBadge score={job.score} />
      </div>

      <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-secondary">
        {job.isRemote ? <span>Remote</span> : job.location ? <span>{job.location}</span> : null}
        {salary && <span>{salary}</span>}
        {posted && <span>{posted}</span>}
      </div>

      {job.reasons.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {job.reasons.slice(0, 4).map((reason) => (
            <li key={reason} className="rounded-full bg-primary-muted px-2.5 py-1 text-xs text-primary">
              ✓ {reason}
            </li>
          ))}
        </ul>
      )}

      {job.appliedStatus === "submitted" && (
        <p className="mt-3 text-xs font-medium text-primary">Applied</p>
      )}
    </Link>
  );
}
