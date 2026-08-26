const SENIORITY_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(intern|internship|trainee)\b/i, "intern"],
  [/\b(junior|jr\.?|entry[- ]level|graduate|associate)\b/i, "junior"],
  [/\b(principal|staff|distinguished|architect)\b/i, "principal"],
  [/\b(director|vp|head of|chief)\b/i, "executive"],
  [/\b(senior|sr\.?|lead)\b/i, "senior"],
];

const EMPLOYMENT_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(part[- ]time)\b/i, "part_time"],
  [/\b(contract|contractor|freelance)\b/i, "contract"],
  [/\b(intern|internship)\b/i, "internship"],
  [/\b(temporary|temp)\b/i, "temporary"],
];

const TITLE_NOISE =
  /\b(remote|hybrid|onsite|on[- ]site|full[- ]time|part[- ]time|contract|urgent|hiring|we are hiring|m\/f\/d|w\/m\/d|h\/f)\b/gi;

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9+#. ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeTitle(title: string): string {
  const withoutBrackets = title.replace(/[([{][^)\]}]*[)\]}]/g, " ");
  const withoutNoise = withoutBrackets.replace(TITLE_NOISE, " ");
  const withoutTrailing = withoutNoise.split(/\s+[-–—|]\s+/)[0] ?? withoutNoise;
  return normalizeText(withoutTrailing);
}

export function normalizeCompanyName(name: string): string {
  return normalizeText(name.replace(/\b(inc|llc|ltd|limited|gmbh|pvt|private|corp|co)\b\.?/gi, " "));
}

export function normalizeLocation(location: string | null | undefined): string {
  if (!location) return "";
  const primary = location.split(/[,/|]/)[0] ?? location;
  return normalizeText(primary);
}

export function detectRemote(...values: Array<string | null | undefined>): boolean {
  return values.some((value) => value != null && /\b(remote|work from home|wfh)\b/i.test(value));
}

export function detectSeniority(title: string): string | null {
  for (const [pattern, seniority] of SENIORITY_PATTERNS) {
    if (pattern.test(title)) return seniority;
  }
  return null;
}

export function detectEmploymentType(...values: Array<string | null | undefined>): string {
  const haystack = values.filter(Boolean).join(" ");
  for (const [pattern, type] of EMPLOYMENT_PATTERNS) {
    if (pattern.test(haystack)) return type;
  }
  return "full_time";
}

export function stripHtml(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<li>/gi, "• ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&quot;|&ldquo;|&rdquo;/g, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const SALARY_PATTERN =
  /(?:(?<currency>[$€£₹]|USD|EUR|GBP|INR)\s*)?(?<low>\d[\d,.]*)\s*(?<lowUnit>k|l|lpa|lakh|cr)?\s*(?:-|–|to)\s*(?:[$€£₹]|USD|EUR|GBP|INR)?\s*(?<high>\d[\d,.]*)\s*(?<highUnit>k|l|lpa|lakh|cr)?/i;

const CURRENCY_MAP: Record<string, string> = {
  $: "USD",
  "€": "EUR",
  "£": "GBP",
  "₹": "INR",
};

function applyUnit(value: number, unit: string | undefined): number {
  switch (unit?.toLowerCase()) {
    case "k":
      return value * 1_000;
    case "l":
    case "lpa":
    case "lakh":
      return value * 100_000;
    case "cr":
      return value * 10_000_000;
    default:
      return value;
  }
}

export interface SalaryRange {
  min: number | null;
  max: number | null;
  currency: string | null;
}

export function extractSalary(text: string | null | undefined): SalaryRange {
  const empty: SalaryRange = { min: null, max: null, currency: null };
  if (!text) return empty;

  const match = SALARY_PATTERN.exec(text);
  if (!match?.groups) return empty;

  const low = Number(match.groups.low?.replace(/[,.](?=\d{3})/g, "").replace(/,/g, ""));
  const high = Number(match.groups.high?.replace(/[,.](?=\d{3})/g, "").replace(/,/g, ""));
  if (!Number.isFinite(low) || !Number.isFinite(high)) return empty;

  const highUnit = match.groups.highUnit ?? match.groups.lowUnit;
  const min = applyUnit(low, match.groups.lowUnit ?? highUnit);
  const max = applyUnit(high, highUnit);
  if (min <= 0 || max < min) return empty;

  const raw = match.groups.currency?.toUpperCase() ?? null;
  const currency = raw ? (CURRENCY_MAP[match.groups.currency!] ?? raw) : null;

  return { min: Math.round(min), max: Math.round(max), currency };
}

const EXPERIENCE_PATTERN = /(\d{1,2})\s*(?:\+|plus)?\s*(?:-|–|to)?\s*(\d{1,2})?\s*(?:\+)?\s*years?/i;

export function extractMinExperienceMonths(text: string | null | undefined): number | null {
  if (!text) return null;
  const match = EXPERIENCE_PATTERN.exec(text);
  if (!match) return null;
  const years = Number(match[1]);
  if (!Number.isFinite(years) || years > 40) return null;
  return years * 12;
}
