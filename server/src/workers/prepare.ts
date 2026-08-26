import { z } from "zod";
import type { Db } from "../db/client";
import { generateStructured } from "../lib/ai";
import type { Env } from "../lib/env";
import { AppError } from "../lib/errors";
import type { ApplicationAnswer } from "../lib/validation";
import {
  buildDeterministicAnswers,
  needsGeneration,
  type AnswerProfile,
  type ApplicationQuestion,
} from "../domain/answers";
import { checkEligibility } from "../domain/eligibility";
import {
  createApplication,
  findApplication,
  markIneligible,
  recordEvent,
  savePreparation,
} from "../repositories/applications";
import { findJob, getScore } from "../repositories/jobs";
import { findActiveResume } from "../repositories/resumes";
import { listUserSkills } from "../repositories/skills";
import { findById } from "../repositories/users";

const BASE_QUESTIONS: ApplicationQuestion[] = [
  { id: "full_name", label: "Full name", type: "short_text", required: true },
  { id: "email", label: "Email", type: "short_text", required: true },
  { id: "phone", label: "Phone", type: "short_text", required: false },
  { id: "location", label: "Current location", type: "short_text", required: false },
  { id: "linkedin", label: "LinkedIn profile", type: "short_text", required: false },
  { id: "resume", label: "Résumé", type: "file", required: true },
  { id: "cover_note", label: "Why are you interested in this role?", type: "long_text", required: false },
];

const generatedSchema = z.object({
  answers: z.array(z.object({ questionId: z.string(), answer: z.string().max(2000) })),
});

export async function deriveRequirements(): Promise<ApplicationQuestion[]> {
  return BASE_QUESTIONS;
}

async function generateOpenAnswers(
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

export async function prepareApplication(
  db: Db,
  env: Env,
  userId: string,
  jobId: string,
): Promise<string | null> {
  const [user, job, resume, score, existing] = await Promise.all([
    findById(db, userId),
    findJob(db, jobId),
    findActiveResume(db, userId),
    getScore(db, userId, jobId),
    findApplication(db, userId, jobId),
  ]);

  if (!user || !job) return null;
  if (existing?.status === "submitted") return existing.id;

  const applicationId =
    existing?.id ??
    (await createApplication(db, {
      userId,
      jobId,
      resumeId: resume?.id ?? null,
      submitter: "handoff",
    }));

  const eligibility = checkEligibility({
    profileStatus: user.profileStatus,
    hasResume: resume !== null,
    score: score?.score ?? null,
    threshold: user.autoPrepareThreshold,
    jobIsOpen: job.is_open === 1,
    alreadyApplied: existing?.status === "submitted",
  });

  if (!eligibility.eligible) {
    await markIneligible(db, applicationId, eligibility.reason);
    await recordEvent(db, applicationId, "ineligible", { reason: eligibility.reason });
    return applicationId;
  }

  const requirements = await deriveRequirements();

  const profile: AnswerProfile = {
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    location: user.location,
    totalExperienceMonths: user.totalExperienceMonths,
    links: user.links,
    skills: [],
    headline: user.headline,
  };

  const { answers, unanswered } = buildDeterministicAnswers(requirements, profile);
  const openQuestions = unanswered.filter(needsGeneration);

  const skills = await listUserSkills(db, userId);
  const generated = await generateOpenAnswers(db, env, openQuestions, {
    jobTitle: job.title,
    companyName: job.company_name,
    description: job.description ?? "",
    profile,
    skills,
  });

  await savePreparation(db, applicationId, requirements, [...answers, ...generated]);
  await recordEvent(db, applicationId, "prepared", {
    answered: answers.length + generated.length,
    generated: generated.length,
  });

  return applicationId;
}
