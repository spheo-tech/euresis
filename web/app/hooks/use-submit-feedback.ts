import { useCallback, useState } from "react";
import { useToast } from "~/components/ui/toast";
import { ApiError } from "~/lib/api-client";

export function useSubmitFeedback(fallbackMessage: string) {
  const { notify } = useToast();
  const [submitError, setSubmitError] = useState<string>();

  const clear = useCallback(() => setSubmitError(undefined), []);

  const fail = useCallback(
    (cause: unknown) => {
      const message = cause instanceof ApiError ? cause.message : fallbackMessage;
      setSubmitError(message);
      notify(message, "error");
    },
    [fallbackMessage, notify],
  );

  const reject = useCallback(
    (message: string) => {
      setSubmitError(message);
      notify(message, "error");
    },
    [notify],
  );

  const succeed = useCallback((message: string) => notify(message), [notify]);

  return { submitError, clear, fail, reject, succeed };
}
