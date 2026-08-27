import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { useRegister } from "~/api/auth";
import { Button } from "~/components/ui/Button";
import { InputField } from "~/components/ui/Field";
import { AuthShell, Steps } from "~/components/ui/Layout";
import { MIN_PASSWORD_LENGTH, ONBOARDING_STEPS, ROUTES } from "~/data/constants";
import { ApiError } from "~/lib/api-client";

const schema = z.object({
  fullName: z.string().trim().min(1, "Enter your name"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(MIN_PASSWORD_LENGTH, `At least ${MIN_PASSWORD_LENGTH} characters`),
});

type FormValues = z.infer<typeof schema>;

export default function Register() {
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string>();

  const register = useRegister();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(undefined);
    try {
      await register.mutateAsync(values);
      navigate(ROUTES.resume);
    } catch (error) {
      setSubmitError(
        error instanceof ApiError ? error.message : "Could not create your account. Try again.",
      );
    }
  });

  return (
    <AuthShell
      title="Create your account"
      subtitle="Takes a minute. You will add your résumé next."
      aside={
        <p className="max-w-xs text-sm text-secondary">
          Euresis reads your résumé once, then finds and scores jobs that match it — so you stop
          searching and start choosing.
        </p>
      }
      footer={
        <p className="text-center text-sm text-secondary">
          Already have an account{" "}
          <Link to={ROUTES.login} className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <Steps steps={ONBOARDING_STEPS} current={0} />

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <InputField
          label="Full name"
          autoComplete="name"
          placeholder="Ada Lovelace"
          error={form.formState.errors.fullName?.message}
          {...form.register("fullName")}
        />

        <InputField
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={form.formState.errors.email?.message}
          {...form.register("email")}
        />

        <InputField
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          error={form.formState.errors.password?.message}
          {...form.register("password")}
        />

        {submitError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {submitError}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={register.isPending}>
          Create account
        </Button>
      </form>
    </AuthShell>
  );
}
