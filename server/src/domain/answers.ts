import type { ApplicationAnswer } from "../lib/validation";

export interface ApplicationQuestion {
  id: string;
  label: string;
  type: "short_text" | "long_text" | "boolean" | "choice" | "file";
  required: boolean;
  choices?: string[];
}

export interface AnswerProfile {
  fullName: string | null;
  email: string;
  phone: string | null;
  location: string | null;
  totalExperienceMonths: number;
  links: Array<{ label: string; url: string }>;
  skills: string[];
  headline: string | null;
}

const PATTERNS: ReadonlyArray<readonly [RegExp, (p: AnswerProfile) => string | null]> = [
  [/\b(first name|given name)\b/i, (p) => p.fullName?.split(" ")[0] ?? null],
  [/\b(last name|surname|family name)\b/i, (p) => p.fullName?.split(" ").slice(1).join(" ") || null],
  [/\b(full name|your name)\b|^name$/i, (p) => p.fullName],
  [/\b(e[- ]?mail)\b/i, (p) => p.email],
  [/\b(phone|mobile|contact number)\b/i, (p) => p.phone],
  [/\b(location|city|where are you based|current location)\b/i, (p) => p.location],
  [
    /\b(linkedin)\b/i,
    (p) => p.links.find((l) => /linkedin/i.test(l.url))?.url ?? null,
  ],
  [
    /\b(github)\b/i,
    (p) => p.links.find((l) => /github/i.test(l.url))?.url ?? null,
  ],
  [
    /\b(portfolio|website|personal site)\b/i,
    (p) => p.links.find((l) => !/linkedin|github/i.test(l.url))?.url ?? null,
  ],
  [
    /\b(years of experience|total experience|how many years)\b/i,
    (p) => String(Math.floor(p.totalExperienceMonths / 12)),
  ],
  [/\b(current title|current role|headline)\b/i, (p) => p.headline],
];

export function answerFromProfile(
  question: ApplicationQuestion,
  profile: AnswerProfile,
): string | null {
  for (const [pattern, resolve] of PATTERNS) {
    if (pattern.test(question.label)) {
      const value = resolve(profile);
      if (value) return value;
    }
  }
  return null;
}

export function needsGeneration(question: ApplicationQuestion): boolean {
  return question.type === "long_text";
}

export function buildDeterministicAnswers(
  questions: ApplicationQuestion[],
  profile: AnswerProfile,
): { answers: ApplicationAnswer[]; unanswered: ApplicationQuestion[] } {
  const answers: ApplicationAnswer[] = [];
  const unanswered: ApplicationQuestion[] = [];

  for (const question of questions) {
    if (question.type === "file") continue;

    const value = answerFromProfile(question, profile);
    if (value) {
      answers.push({
        questionId: question.id,
        question: question.label,
        answer: value,
        source: "profile",
        required: question.required,
      });
      continue;
    }

    unanswered.push(question);
  }

  return { answers, unanswered };
}
