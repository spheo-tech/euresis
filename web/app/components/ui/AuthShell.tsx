import type { ReactNode } from "react";
import { Link } from "react-router";
import { ROUTES } from "~/data/constants";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  aside?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, aside, children, footer }: AuthShellProps) {
  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -left-32 size-[34rem] rounded-full bg-primary/12 blur-[110px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/3 -right-40 size-[38rem] rounded-full bg-primary/8 blur-[120px]"
      />

      <Link
        to={ROUTES.home}
        className="absolute top-6 left-5 z-10 text-lg font-semibold tracking-tight text-heading sm:top-8 sm:left-8 lg:hidden"
      >
        Euresis
      </Link>

      <div className="relative z-[1] mx-auto flex min-h-dvh w-full max-w-6xl items-center justify-center px-5 py-14 sm:px-8 lg:gap-14 lg:px-10 xl:gap-20">
        <div className="relative hidden flex-1 lg:block">
          <Link
            to={ROUTES.home}
            className="relative mb-12 block text-lg font-semibold tracking-tight text-heading"
          >
            Euresis
          </Link>
          {aside}
          <p className="relative mt-12 text-xs text-secondary">
            Your résumé stays private to your account.
          </p>
        </div>

        <div className="w-full lg:max-w-[27rem] lg:flex-shrink-0">
          <div className="glass-card rounded-3xl px-6 py-8 sm:px-9 sm:py-10">
            <h1 className="text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-3xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2.5 text-sm leading-relaxed text-secondary">{subtitle}</p>
            )}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-7">{footer}</div>}
          </div>
        </div>
      </div>
    </main>
  );
}
