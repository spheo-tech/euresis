export const ROUTES = {
  home: "/",
  register: "/register",
  resume: "/register/resume",
  parsing: "/register/parsing",
  review: "/register/review",
  manual: "/register/manual",
  login: "/login",
  jobs: "/jobs",
  job: (id: string) => `/jobs/${id}`,
  apply: (id: string) => `/jobs/${id}/apply`,
  applications: "/applications",
  settings: "/settings",
} as const;

export const RESUME_ACCEPT = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const MIN_PASSWORD_LENGTH = 10;

export const ONBOARDING_STEPS = ["Account", "Résumé", "Review"];

export const SCORE_FILTERS = [
  { label: "All", value: 0 },
  { label: "60+", value: 60 },
  { label: "75+", value: 75 },
  { label: "90+", value: 90 },
] as const;

export const APPLICATION_STATUS_LABELS: Record<string, string> = {
  preparing: "Preparing",
  ready: "Ready to send",
  submitted: "Sent",
  failed: "Failed",
  skipped: "Skipped",
};

export const THEME_COLOR = "#08090a";
