import type { Db } from "../db/client";
import { generateStructured } from "../lib/ai";
import type { Env } from "../lib/env";
import { AppError } from "../lib/errors";
import { parsedProfileSchema, type ParsedProfile } from "../lib/validation";
import { findResume, setParseStatus } from "../repositories/resumes";
import { replaceEducations, replaceExperiences } from "../repositories/profile";
import { setUserSkills } from "../repositories/skills";
import { setProfileStatus, updateProfile } from "../repositories/users";

const MAX_TEXT_CHARACTERS = 12_000;

const SYSTEM_PROMPT = `You extract structured data from résumés.

Return ONLY a JSON object with these keys:
fullName, headline, email, phone, location (strings or null),
totalExperienceMonths (integer months of professional experience, or null),
links (array of {label, url}),
skills (array of technology and professional skill names, lowercase),
experiences (array of {organisation, title, location, startedOn, endedOn, isCurrent, summary}),
educations (array of {institution, qualification, fieldOfStudy, startedOn, endedOn}).

Rules:
- Dates use YYYY-MM when known, otherwise YYYY, otherwise null.
- Never invent information that is not in the résumé. Use null when unsure.
- skills: list concrete skills only, not sentences.
- totalExperienceMonths: sum actual professional roles, excluding internships.`;

export async function structureProfile(db: Db, env: Env, resumeId: string): Promise<void> {
  const resume = await findResume(db, resumeId);
  if (!resume || !resume.extracted_text) return;
  if (resume.parse_status === "ready") return;

  await setParseStatus(db, resumeId, "structuring");
  await setProfileStatus(db, resume.user_id, "structuring");

  let parsed: ParsedProfile;

  try {
    parsed = await generateStructured({
      db,
      env,
      sensitivity: "personal",
      schema: parsedProfileSchema,
      kind: "resume.structure",
      system: SYSTEM_PROMPT,
      user: resume.extracted_text.slice(0, MAX_TEXT_CHARACTERS),
      maxTokens: 3000,
    });
  } catch (error) {
    if (error instanceof AppError && error.retryable) {
      await setParseStatus(db, resumeId, "extracted");
      await setProfileStatus(db, resume.user_id, "structuring");
      throw error;
    }
    await setParseStatus(
      db,
      resumeId,
      "failed",
      "We could not read this résumé automatically. You can enter your details manually.",
    );
    await setProfileStatus(db, resume.user_id, "failed");
    return;
  }

  await updateProfile(db, resume.user_id, {
    fullName: parsed.fullName,
    headline: parsed.headline,
    phone: parsed.phone,
    location: parsed.location,
    totalExperienceMonths: parsed.totalExperienceMonths ?? 0,
    links: parsed.links,
  });

  if (parsed.skills.length > 0) {
    await setUserSkills(
      db,
      resume.user_id,
      parsed.skills.map((name) => ({ name, source: "parsed" as const })),
    );
  }

  if (parsed.experiences.length > 0) {
    await replaceExperiences(db, resume.user_id, parsed.experiences, "parsed");
  }

  if (parsed.educations.length > 0) {
    await replaceEducations(db, resume.user_id, parsed.educations, "parsed");
  }

  await setParseStatus(db, resumeId, "ready");
  await setProfileStatus(db, resume.user_id, "ready");
}
