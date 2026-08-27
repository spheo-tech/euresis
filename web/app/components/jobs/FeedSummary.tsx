import { Icon, type IconName } from "~/components/ui/Icon";
import type { JobListItem } from "~/types/api";

interface Stat {
  label: string;
  value: number;
  icon: IconName;
  accent?: boolean;
}

export function FeedSummary({ jobs }: { jobs: JobListItem[] }) {
  const excellent = jobs.filter((job) => job.score >= 90).length;
  const strong = jobs.filter((job) => job.score >= 75).length;
  const applied = jobs.filter((job) => job.appliedStatus === "submitted").length;

  const stats: Stat[] = [
    { label: "Matches", value: jobs.length, icon: "search" },
    { label: "Excellent", value: excellent, icon: "sparkle", accent: true },
    { label: "Strong fit", value: strong, icon: "check" },
    { label: "Applied", value: applied, icon: "clipboard" },
  ];

  return (
    <ul className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map((stat) => (
        <li key={stat.label} className="surface-card rounded-2xl p-4">
          <span
            className={
              stat.accent
                ? "ring-primary-soft mb-3 flex size-9 items-center justify-center rounded-xl bg-primary-muted text-primary"
                : "mb-3 flex size-9 items-center justify-center rounded-xl bg-surface-raised text-secondary"
            }
          >
            <Icon name={stat.icon} size={17} />
          </span>
          <p
            className={
              stat.accent
                ? "text-2xl font-semibold tracking-tight text-primary"
                : "text-2xl font-semibold tracking-tight text-heading"
            }
          >
            {stat.value}
          </p>
          <p className="mt-0.5 text-xs text-secondary">{stat.label}</p>
        </li>
      ))}
    </ul>
  );
}
