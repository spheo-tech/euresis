import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cn } from "~/lib/cn";

const CONTROL =
  "w-full rounded-xl border border-border bg-surface px-4 py-3 text-heading placeholder:text-secondary/60 focus:border-primary focus:outline-none";

interface FieldShellProps {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  badge?: ReactNode;
  children: ReactNode;
}

export function FieldShell({ label, error, hint, badge, children }: FieldShellProps) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-2 text-sm font-medium text-heading">
        {label}
        {badge}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-secondary">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  badge?: ReactNode;
}

export function InputField({ label, error, hint, badge, className, ...props }: InputFieldProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} badge={badge}>
      <input {...props} className={cn(CONTROL, error && "border-danger", className)} />
    </FieldShell>
  );
}

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  badge?: ReactNode;
}

export function TextAreaField({ label, error, hint, badge, className, ...props }: TextAreaFieldProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} badge={badge}>
      <textarea {...props} className={cn(CONTROL, "min-h-28 resize-y", error && "border-danger", className)} />
    </FieldShell>
  );
}
