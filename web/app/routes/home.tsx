import { Link } from "react-router";
import { Icon } from "~/components/ui/icon";
import { FeatureGrid } from "~/components/marketing/feature-grid";
import { HeroPreview } from "~/components/marketing/hero-preview";
import { ROUTES } from "~/data/constants";

export default function Home() {
  return (
    <main className="min-h-dvh overflow-x-hidden">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <span className="text-lg font-semibold tracking-tight text-heading">Euresis</span>
        <div className="flex items-center gap-2">
          <Link
            to={ROUTES.login}
            className="hidden min-h-11 items-center px-4 text-sm font-medium text-secondary transition-colors hover:text-heading sm:inline-flex"
          >
            Sign in
          </Link>
          <Link
            to={ROUTES.register}
            className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium text-heading transition-colors hover:border-primary/50"
          >
            Get started
          </Link>
        </div>
      </header>

      <section className="mx-auto w-full max-w-6xl px-5 pt-10 pb-20 sm:px-8 lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14 lg:pt-20">
        <div>
          <span className="ring-primary-soft inline-flex items-center gap-2 rounded-full bg-primary-muted px-3 py-1.5 text-xs font-medium text-primary">
            <Icon name="sparkle" size={13} />
            Applications prepared while you sleep
          </span>

          <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Stop searching.
            <br />
            <span className="text-gradient">Start choosing.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-secondary sm:text-lg">
            Euresis reads your résumé once, then watches the job market for you — scoring every
            opening against your profile and drafting the application before you open the app.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              to={ROUTES.register}
              className="surface-glow inline-flex min-h-13 items-center justify-center rounded-xl bg-primary px-8 text-base font-semibold text-on-primary transition-colors hover:bg-primary-strong"
            >
              Get started free
            </Link>
            <Link
              to={ROUTES.login}
              className="inline-flex min-h-13 items-center justify-center rounded-xl border border-border px-8 text-base font-medium text-secondary transition-colors hover:border-primary/50 hover:text-heading"
            >
              I have an account
            </Link>
          </div>

          <p className="mt-5 text-xs text-secondary">
            No credit card. Your résumé stays private to your account.
          </p>
        </div>

        <HeroPreview />
      </section>

      <FeatureGrid />

      <section className="mx-auto w-full max-w-6xl px-5 pb-24 sm:px-8">
        <div className="surface-card surface-glow flex flex-col items-center gap-5 rounded-3xl px-6 py-12 text-center sm:py-16">
          <h2 className="max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Your next role is already posted. You just have not seen it yet.
          </h2>
          <Link
            to={ROUTES.register}
            className="inline-flex min-h-13 items-center justify-center rounded-xl bg-primary px-8 text-base font-semibold text-on-primary transition-colors hover:bg-primary-strong"
          >
            Upload your résumé
          </Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto w-full max-w-6xl px-5 py-8 text-xs text-secondary sm:px-8">
          Euresis — job intelligence and application automation
        </div>
      </footer>
    </main>
  );
}
