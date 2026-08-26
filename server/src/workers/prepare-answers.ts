import { z } from "zod";
import type { Db } from "../db/client";
import { generateStructured } from "../lib/ai";
import type { Env } from "../lib/env";
import { AppError } from "../lib/errors";
import type { ApplicationAnswer } from "../lib/validation";
import type { AnswerProfile, ApplicationQuestion } from "../domain/answers";

const BASE_QUESTIONS: ApplicationQuestion[] = [
  { id: "full_name", label: "Full name", type: "short_text", required: true },
  { id: "email", label: "Email", type: "short_text", required: true },
  { id: "phone", label: "Phone", type: "short_text", required: false },
  { id: "location", label: "Current location", type: "short_text", required: false },
  { id: "linkedin", label: "LinkedIn profile", type: "short_text", required: false },
  { id: "resume", label: "Résumé", type: "file", required: true },
  { id: "cover_note", label: "Why are you interested in this role?", type: "long_text", required: false },
];


export async function deriveRequirements(): Promise<ApplicationQuestion[]> {
  return BASE_QUESTIONS;
}

const generatedSchema = z.object({
  answers: z.array(z.object({ questionId: z.string(), answer: z.string().max(2000) })),
});

export async function generateOpenAnswers(
  db: Db,
  env: Env,
  questions: ApplicationQuestion[],
  context: { jobTitle: string; companyName: string; description: string; profile: AnswerProfile; skills: string[] },
): Promise<ApplicationAnswer[]> {
  if (questions.length === 0) return [];

  const system = `You draft concise, honest job application answers in the candidate's voice.

Rules:
- Use ONLY facts given about the candidate. Never invent employers, dates, or achievements.
- 60-120 words per answer. Plain, direct, no clichés or flattery.
- First person. No greeting or sign-off.
- Return JSON: {"answers":[{"questionId":"...","answer":"..."}]}`;

  const user = `Role: ${context.jobTitle} at ${context.companyName}

Job description (truncated):
${context.description.slice(0, 1200)}

Candidate:
- Name: ${context.profile.fullName ?? "Not given"}
- Current title: ${context.profile.headline ?? "Not given"}
- Experience: ${Math.floor(context.profile.totalExperienceMonths / 12)} years
- Location: ${context.profile.location ?? "Not given"}
- Skills: ${context.skills.slice(0, 25).join(", ")}

Questions:
${questions.map((q) => `- ${q.id}: ${q.label}`).join("\n")}`;

  try {
    const result = await generateStructured({
      db,
      env,
      sensitivity: "personal",
      schema: generatedSchema,
      kind: "application.answers",
      system,
      user,
      maxTokens: 1200,
    });

    const drafted: ApplicationAnswer[] = [];
    for (const item of result.answers) {
      const question = questions.find((q) => q.id === item.questionId);
      if (!question) continue;
      drafted.push({
        questionId: question.id,
        question: question.label,
        answer: item.answer,
        source: "ai",
        required: question.required,
      });
    }
    return drafted;
  } catch (error) {
    if (error instanceof AppError && error.retryable) throw error;
    return [];
  }
}

