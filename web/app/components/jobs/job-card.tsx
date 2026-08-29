import { Link } from "react-router";
import { Icon } from "~/components/ui/icon";
import { ROUTES } from "~/data/constants";
import { formatRelativeDate, formatSalary } from "~/lib/format";
import type { JobListItem } from "~/types/jobs";
import { ScoreBadge } from "~/components/jobs/score-badge";

export function JobCard({ job }: { job: JobListItem }) {
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency);
  const posted = formatRelativeDate(job.postedAt);
  const place = job.isRemote ? "Remote" : job.location;

  return (
    <Link
      to={ROUTES.job(job.id)}
      className="surface-card group flex h-full flex-col rounded-2xl p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-medium text-heading transition-colors group-hover:text-primary">
            {job.title}
          </h3>
          <p className="mt-0.5 truncate text-sm text-secondary">{job.companyName}</p>
        </div>
        <ScoreBadge score={job.score} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-secondary">
        {place && (
          <span className="inline-flex items-center gap-1.5">
            <Icon name="location" size={14} />
            {place}
          </span>
        )}
        {salary && (
          <span className="inline-flex items-center gap-1.5">
            <Icon name="wallet" size={14} />
            {salary}
          </span>
        )}
        {posted && <span>{posted}</span>}
      </div>

      {job.reasons.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {job.reasons.slice(0, 4).map((reason) => (
            <li
              key={reason}
              className="inline-flex items-center gap-1 rounded-full bg-primary-muted px-2.5 py-1 text-xs text-primary"
            >
              <Icon name="check" size={12} />
              {reason}
            </li>
          ))}
        </ul>
      )}

      {job.appliedStatus === "submitted" && (
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
          <Icon name="check" size={14} />
          Applied
        </p>
      )}
    </Link>
  );
}
