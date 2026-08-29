import { Icon } from "~/components/ui/icon";
import { cn } from "~/lib/cn";
import type { JobListItem } from "~/types/jobs";
import type { IconName } from "~/types/ui";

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
    <ul className="mb-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
      {stats.map((stat) => (
        <li
          key={stat.label}
          className={cn(
            "surface-card rounded-2xl px-3.5 py-3 lg:px-5 lg:py-4",
            stat.accent && "border-primary/25",
          )}
        >
          <div className="flex items-center gap-2">
            <Icon
              name={stat.icon}
              size={15}
              className={stat.accent ? "text-primary" : "text-secondary"}
            />
            <span className="truncate text-xs text-secondary">{stat.label}</span>
          </div>
          <p
            className={cn(
              "mt-1.5 text-2xl font-semibold tracking-tight lg:text-3xl",
              stat.accent ? "text-primary" : "text-heading",
            )}
          >
            {stat.value}
          </p>
        </li>
      ))}
    </ul>
  );
}
