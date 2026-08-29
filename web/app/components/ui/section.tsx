import type { ReactNode } from "react";
import { cn } from "~/lib/cn";

interface SectionProps {
  title: string;
  children: ReactNode;
  compact?: boolean;
  className?: string;
}

export function Section({ title, children, compact = false, className }: SectionProps) {
  return (
    <section className={cn(compact ? "mb-6" : "mb-8", className)}>
      <h2
        className={cn(
          "text-sm font-semibold uppercase tracking-wide text-secondary",
          compact ? "mb-2" : "mb-3",
        )}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
