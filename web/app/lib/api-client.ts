export const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8787";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly kind?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function parseError(response: Response): Promise<never> {
  let message = "Something went wrong";
  let kind: string | undefined;

  try {
    const body = (await response.json()) as { error?: string; kind?: string };
    if (body.error) message = body.error;
    kind = body.kind;
  } catch {
    message = response.statusText || message;
  }

  throw new ApiError(response.status, message, kind);
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, signal } = options;
  const isFormData = body instanceof FormData;

  const init: RequestInit = {
    method,
    credentials: "include",
    ...(signal ? { signal } : {}),
  };

  if (body !== undefined) {
    init.body = isFormData ? body : JSON.stringify(body);
    if (!isFormData) init.headers = { "content-type": "application/json" };
  }

  const response = await fetch(`${API_URL}${path}`, init);

  if (!response.ok) await parseError(response);
  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}
