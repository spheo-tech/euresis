import { extractText, getDocumentProxy } from "unpdf";
import type { Db } from "../db/client";
import type { Env } from "../lib/env";
import { internalError } from "../lib/errors";
import { enqueue } from "../lib/queue";
import { TASK } from "../lib/tasks";
import {
  findResume,
  incrementAttempts,
  saveExtraction,
  setParseStatus,
} from "../repositories/resumes";
import { setProfileStatus } from "../repositories/users";

const MAX_PAGES_PER_INVOCATION = 3;
const MIN_USEFUL_CHARACTERS = 120;
const MAX_ATTEMPTS = 3;

async function extractDocx(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const raw = new TextDecoder().decode(bytes);

  const matches = raw.match(/<w:t[^>]*>([^<]*)<\/w:t>/g);
  if (!matches) return "";

  return matches
    .map((match) => match.replace(/<[^>]+>/g, ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function extractResume(
  db: Db,
  env: Env,
  resumeId: string,
  startPage = 0,
): Promise<void> {
  const resume = await findResume(db, resumeId);
  if (!resume || resume.parse_status === "ready") return;

  const attempts = await incrementAttempts(db, resumeId);
  if (attempts > MAX_ATTEMPTS) {
    await setParseStatus(db, resumeId, "failed", "Could not read this file after several attempts");
    await setProfileStatus(db, resume.user_id, "failed");
    return;
  }

  await setParseStatus(db, resumeId, "extracting");
  await setProfileStatus(db, resume.user_id, "extracting");

  const object = await env.RESUMES.get(resume.r2_key);
  if (!object) {
    await setParseStatus(db, resumeId, "failed", "Uploaded file is no longer available");
    await setProfileStatus(db, resume.user_id, "failed");
    return;
  }

  const buffer = await object.arrayBuffer();

  if (resume.mime_type.includes("word") || resume.filename.toLowerCase().endsWith(".docx")) {
    const text = await extractDocx(buffer);
    if (text.length < MIN_USEFUL_CHARACTERS) {
      await setParseStatus(db, resumeId, "failed", "No readable text found in this document");
      await setProfileStatus(db, resume.user_id, "failed");
      return;
    }
    await saveExtraction(db, resumeId, text, 0, "extracted");
    await enqueue(db, env, { type: TASK.structureProfile, resumeId });
    return;
  }

  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const totalPages = pdf.numPages;
  const endPage = Math.min(startPage + MAX_PAGES_PER_INVOCATION, totalPages);

  const { text } = await extractText(pdf, { mergePages: false });
  const pages = Array.isArray(text) ? text : [String(text)];
  const slice = pages.slice(startPage, endPage).join("\n\n");
  const combined = `${resume.extracted_text ?? ""}\n\n${slice}`.trim();

  if (endPage < totalPages) {
    await saveExtraction(db, resumeId, combined, endPage, "extracting");
    await enqueue(db, env, { type: TASK.extractResume, resumeId, page: endPage });
    return;
  }

  if (combined.length < MIN_USEFUL_CHARACTERS) {
    await setParseStatus(
      db,
      resumeId,
      "failed",
      "This looks like a scanned or image-only file. Enter your details manually, or upload a text-based PDF.",
    );
    await setProfileStatus(db, resume.user_id, "failed");
    return;
  }

  await saveExtraction(db, resumeId, combined, totalPages, "extracted");
  await enqueue(db, env, { type: TASK.structureProfile, resumeId });
}

export function assertPdfMagic(bytes: Uint8Array): void {
  const header = String.fromCharCode(...bytes.slice(0, 4));
  if (header !== "%PDF") throw internalError("Not a PDF");
}
