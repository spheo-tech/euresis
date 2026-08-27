const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

export function formatSalary(
  min: number | null,
  max: number | null,
  currency: string | null,
): string | null {
  if (min == null && max == null) return null;

  const symbol = currency ? (CURRENCY_SYMBOLS[currency] ?? `${currency} `) : "";
  const compact = (value: number) => {
    if (currency === "INR" && value >= 100_000) return `${(value / 100_000).toFixed(1)}L`;
    if (value >= 1000) return `${Math.round(value / 1000)}k`;
    return String(value);
  };

  if (min != null && max != null) return `${symbol}${compact(min)} - ${symbol}${compact(max)}`;
  return `${symbol}${compact((min ?? max) as number)}`;
}

export function formatExperience(months: number): string {
  if (months <= 0) return "No experience yet";
  const years = Math.floor(months / 12);
  if (years === 0) return `${months} months`;
  return years === 1 ? "1 year" : `${years} years`;
}

export function formatRelativeDate(iso: string | null): string | null {
  if (!iso) return null;

  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;

  const days = Math.floor((Date.now() - then) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

export function formatDateRange(started: string | null, ended: string | null, isCurrent: boolean): string {
  const from = started ?? "";
  const to = isCurrent ? "Present" : (ended ?? "");
  if (!from && !to) return "";
  return `${from}${from && to ? " – " : ""}${to}`;
}

export function initialsFrom(name: string | null | undefined, fallback: string): string {
  const source = name?.trim() || fallback;
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}
