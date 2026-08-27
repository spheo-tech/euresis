import type { ReactNode } from "react";
import { Link } from "react-router";
import { ROUTES } from "~/data/constants";
import { cn } from "~/lib/cn";

interface AppShellProps {
  children: ReactNode;
  className?: string;
}

export function AppShell({ children, className }: AppShellProps) {
  return (
    <div className="min-h-dvh pb-24 sm:pb-0 sm:pl-64">
      <div className={cn("mx-auto w-full max-w-6xl px-4 py-6 sm:px-10 sm:py-12", className)}>
        {children}
      </div>
    </div>
  );
}

interface AuthShellProps {
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, aside, children, footer }: AuthShellProps) {
  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr] xl:grid-cols-[1.15fr_1fr]">
      <div className="relative hidden overflow-hidden border-r border-border bg-surface/40 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <Link to={ROUTES.home} className="relative text-lg font-semibold tracking-tight text-heading">
          Euresis
        </Link>
        {aside}
        <p className="relative text-xs text-secondary">
          Your résumé stays private to your account.
        </p>
      </div>

      <div className="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-8 lg:px-12 xl:px-16">
        <div className="mx-auto w-full max-w-md lg:mx-0 lg:max-w-[26rem]">
          <Link
            to={ROUTES.home}
            className="mb-10 block text-lg font-semibold tracking-tight text-heading lg:hidden"
          >
            Euresis
          </Link>
          <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-3xl">
            {title}
          </h1>
          {subtitle && <p className="mt-2.5 text-sm leading-relaxed text-secondary">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-7">{footer}</div>}
        </div>
      </div>
    </main>
  );
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-secondary">{subtitle}</p>}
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
        "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-5 py-4 backdrop-blur",
        withNav && "bottom-16 sm:bottom-0 sm:left-64",
      )}
    >
      <div className="mx-auto max-w-3xl">{children}</div>
    </div>
  );
}
