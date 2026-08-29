import type { IconName } from "~/components/ui/icon";

export const PREVIEW_JOBS = [
  {
    title: "Senior Full Stack Engineer",
    company: "Nimbus Technologies",
    score: 96,
    reasons: ["React", "Node.js", "Hyderabad"],
  },
  {
    title: "Backend Engineer, Platform",
    company: "Arcline",
    score: 91,
    reasons: ["TypeScript", "Remote"],
  },
  {
    title: "Product Engineer",
    company: "Vellum Labs",
    score: 84,
    reasons: ["Full stack", "Salary match"],
  },
] as const;

export const FEATURES: { title: string; body: string; icon: IconName }[] = [
  {
    title: "Always collecting",
    body: "Greenhouse, Lever, and company career pages are checked around the clock. New roles reach you without a search.",
    icon: "search",
  },
  {
    title: "Scored against you",
    body: "Every posting is matched on skills, experience, location, and salary — then ranked, so the best sits at the top.",
    icon: "sparkle",
  },
  {
    title: "No duplicates",
    body: "The same job posted on four boards becomes one entry, with every source kept behind it.",
    icon: "clipboard",
  },
  {
    title: "Applications drafted",
    body: "Answers are prepared from your profile before you open the app. You review and send.",
    icon: "file",
  },
  {
    title: "Company signals",
    body: "Openings that suddenly grow are flagged, so you apply while a team is still hiring.",
    icon: "building",
  },
  {
    title: "Nothing sent silently",
    body: "Every application waits for your approval. You stay in control of what goes out.",
    icon: "check",
  },
];

export const HOW_IT_WORKS = [
  {
    title: "Add your résumé",
    body: "We read it once and build your profile. You correct anything we got wrong.",
  },
  {
    title: "We watch the market",
    body: "Jobs are collected, deduplicated, and scored against your profile in the background.",
  },
  {
    title: "Apply in one tap",
    body: "Open a prepared application, check the answers, and send it.",
  },
];

export const AUTH_HIGHLIGHTS: { title: string; body: string; icon: IconName }[] = [
  {
    title: "One résumé, no forms",
    body: "Upload it once. Your skills, roles, and experience are read for you.",
    icon: "file",
  },
  {
    title: "Matches while you are away",
    body: "Jobs are collected and scored in the background, ranked by the time you return.",
    icon: "search",
  },
  {
    title: "Applications ready to send",
    body: "Answers are drafted from your profile. Nothing is sent without your approval.",
    icon: "sparkle",
  },
];
