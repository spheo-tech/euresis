import { rateLimited, timeoutError, upstreamError } from "@/lib/errors";

export const SUBREQUEST_BUDGET = 40;

interface FetchOptions extends RequestInit {
  timeoutMs?: number;
  retries?: number;
}

export class SubrequestBudget {
  private used = 0;

  constructor(private readonly limit: number = SUBREQUEST_BUDGET) {}

  get remaining(): number {
    return Math.max(0, this.limit - this.used);
  }

  spend(count = 1): boolean {
    if (this.remaining < count) return false;
    this.used += count;
    return true;
  }
}

export async function fetchJson<T>(url: string, options: FetchOptions = {}): Promise<T> {
  const { timeoutMs = 10_000, retries = 2, ...init } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 2 ** attempt * 250));
    }

    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
        headers: { accept: "application/json", ...init.headers },
      });

      if (response.status === 429) {
        lastError = rateLimited(`Rate limited by ${new URL(url).host}`);
        continue;
      }

      if (response.status >= 500) {
        lastError = upstreamError(`${new URL(url).host} returned ${response.status}`);
        continue;
      }

      if (!response.ok) {
        throw upstreamError(`${new URL(url).host} returned ${response.status}`, {
          body: await response.text().catch(() => ""),
        });
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof DOMException && error.name === "TimeoutError") {
        lastError = timeoutError(`Timed out calling ${new URL(url).host}`);
        continue;
      }
      throw error;
    }
  }

  throw lastError ?? upstreamError(`Failed calling ${url}`);
}
