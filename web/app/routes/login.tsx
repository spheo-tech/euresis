import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { useLogin } from "~/api/auth";
import { Button } from "~/components/ui/Button";
import { InputField } from "~/components/ui/Field";
import { AuthShell } from "~/components/ui/Layout";
import { ROUTES } from "~/data/constants";
import { ApiError } from "~/lib/api-client";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

type FormValues = z.infer<typeof schema>;

const NEXT_ROUTE: Record<string, string> = {
  pending: ROUTES.resume,
  extracting: ROUTES.parsing,
  structuring: ROUTES.parsing,
  ready: ROUTES.review,
  failed: ROUTES.manual,
  confirmed: ROUTES.jobs,
};

export default function Login() {
  const navigate = useNavigate();
  const login = useLogin();
  const [submitError, setSubmitError] = useState<string>();

  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitError(undefined);
    try {
      const result = await login.mutateAsync(values);
      navigate(NEXT_ROUTE[result.profileStatus] ?? ROUTES.jobs, { replace: true });
    } catch (error) {
      setSubmitError(
        error instanceof ApiError ? error.message : "Could not sign you in. Try again.",
      );
    }
  });

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your matches."
      aside={
        <p className="max-w-xs text-sm text-secondary">
          New jobs are collected and scored while you are away. Your feed is ranked by the time you
          return.
        </p>
      }
      footer={
        <p className="text-center text-sm text-secondary">
          New here{" "}
          <Link to={ROUTES.register} className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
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
          autoComplete="current-password"
          error={form.formState.errors.password?.message}
          {...form.register("password")}
        />

        {submitError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {submitError}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={login.isPending}>
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}
