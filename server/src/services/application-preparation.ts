import type { Db } from "@/db/client";
import type { Env } from "@/lib/env";
import { deriveRequirements, generateOpenAnswers } from "@/services/answer-generation";
import { buildDeterministicAnswers, needsGeneration } from "@/domain/answers";
import type { AnswerProfile } from "@/types/application";
import { checkEligibility } from "@/domain/eligibility";
import {
  createApplication,
  findApplication,
  markIneligible,
  recordEvent,
  savePreparation,
} from "@/repositories/applications";
import { findJob, getScore } from "@/repositories/jobs";
import { findActiveResume } from "@/repositories/resumes";
import { listUserSkills } from "@/repositories/skills";
import { findById } from "@/repositories/users";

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
    jobIsOpen: job.isOpen,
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
    companyName: job.companyName,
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
