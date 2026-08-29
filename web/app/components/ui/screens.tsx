import type { ReactNode } from "react";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";

interface LoadingScreenProps {
  message?: string;
  inline?: boolean;
}

export function LoadingScreen({ message = "Loading", inline = false }: LoadingScreenProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6",
        inline ? "min-h-[40vh]" : "min-h-dvh",
      )}
    >
      <span className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      <p className="text-sm text-secondary">{message}</p>
    </div>
  );
}

interface ErrorScreenProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
  inline?: boolean;
}

export function ErrorScreen({
  title = "Something went wrong",
  message,
  onRetry,
  action,
  inline = false,
}: ErrorScreenProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 text-center",
        inline ? "min-h-[40vh]" : "min-h-dvh",
      )}
    >
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="max-w-sm text-sm text-secondary">{message}</p>
      <div className="mt-2 flex gap-2">
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
        {action}
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  message: string;
  action?: ReactNode;
}

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <div className="surface-card flex flex-col items-center justify-center gap-2 rounded-2xl px-6 py-16 text-center">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="max-w-xs text-sm text-secondary">{message}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function JobCardSkeleton() {
  return (
    <div className="surface-card animate-pulse rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="h-4 w-3/5 rounded bg-surface-raised" />
          <div className="mt-2 h-3 w-2/5 rounded bg-surface-raised" />
        </div>
        <div className="size-10 shrink-0 rounded-full bg-surface-raised" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="h-3 w-16 rounded bg-surface-raised" />
        <div className="h-3 w-20 rounded bg-surface-raised" />
      </div>
    </div>
  );
}
