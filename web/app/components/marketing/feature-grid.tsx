import { Icon } from "~/components/ui/icon";
import { FEATURES, HOW_IT_WORKS } from "~/data/marketing";

export function FeatureGrid() {
  return (
    <>
      <section className="border-y border-border bg-surface/40">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <h2 className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-4xl">
            A job search that runs without you
          </h2>
          <p className="mt-3 max-w-xl text-secondary">
            Every step between a job being posted and your application being ready is automated.
          </p>

          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="surface-card rounded-2xl p-6">
                <span className="ring-primary-soft mb-4 flex size-11 items-center justify-center rounded-xl bg-primary-muted text-primary">
                  <Icon name={feature.icon} size={22} />
                </span>
                <h3 className="text-base font-medium text-heading">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-secondary">{feature.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-4xl">Three steps, then done</h2>

        <ol className="mt-10 grid gap-4 sm:grid-cols-3">
          {HOW_IT_WORKS.map((step, index) => (
            <li key={step.title} className="relative surface-card rounded-2xl p-6">
              <span className="text-5xl font-semibold text-primary/15">{index + 1}</span>
              <h3 className="mt-2 text-base font-medium text-heading">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
