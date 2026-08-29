import type { ReactNode } from "react";
import { useProfile } from "~/api/profile";
import { cn } from "~/lib/cn";
import { TopBar } from "~/components/ui/top-bar";

interface AppShellProps {
  children: ReactNode;
  narrow?: boolean;
  className?: string;
}

export function AppShell({ children, narrow = false, className }: AppShellProps) {
  const { data } = useProfile();

  return (
    <div className="min-h-dvh pb-24 sm:pb-0 sm:pl-64">
      <TopBar name={data?.profile.fullName} email={data?.profile.email} />
      <div
        className={cn(
          "mx-auto w-full px-4 pt-[calc(3.5rem+env(safe-area-inset-top)+1.25rem)] pb-6 sm:px-10 sm:py-12",
          narrow ? "max-w-3xl" : "max-w-6xl",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6 sm:items-end sm:gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && (
          <p className="mt-1 hidden text-sm text-secondary sm:block">{subtitle}</p>
        )}
      </div>
      {actions}
    </header>
  );
}

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={cn("surface-card rounded-2xl p-5 sm:p-6", className)}>
      {children}
    </div>
  );
}

interface StepsProps {
  steps: string[];
  current: number;
}

export function Steps({ steps, current }: StepsProps) {
  return (
    <ol className="mb-8 flex items-center gap-2" aria-label="Progress">
      {steps.map((step, index) => (
        <li key={step} className="flex flex-1 items-center gap-2">
          <span
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
              index < current && "bg-primary/20 text-primary",
              index === current && "bg-primary text-on-primary",
              index > current && "border border-border text-secondary",
            )}
          >
            {index + 1}
          </span>
          <span
            className={cn(
              "hidden text-xs sm:block",
              index === current ? "font-medium text-heading" : "text-secondary",
            )}
          >
            {step}
          </span>
          {index < steps.length - 1 && <span className="h-px flex-1 bg-border" />}
        </li>
      ))}
    </ol>
  );
}

interface StickyBarProps {
  children: ReactNode;
  withNav?: boolean;
}

export function StickyBar({ children, withNav = false }: StickyBarProps) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-5 sm:py-4",
        withNav && "bottom-16 sm:bottom-0 sm:left-64",
      )}
    >
      <div className="mx-auto max-w-3xl">{children}</div>
    </div>
  );
}
