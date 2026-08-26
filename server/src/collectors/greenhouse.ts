import { z } from "zod";
import {
  detectEmploymentType,
  detectRemote,
  detectSeniority,
  extractMinExperienceMonths,
  extractSalary,
  normalizeLocation,
  normalizeTitle,
  stripHtml,
} from "../domain/normalize";
import { extractSkillsFromText } from "../domain/skills";
import { upstreamError } from "../lib/errors";
import { fetchJson } from "../lib/http";
import type { NormalizedJob } from "../repositories/jobs";
import type { CollectContext, CollectResult, JobCollector } from "./types";

const PAGE_SIZE = 25;

const boardSchema = z.object({
  jobs: z.array(
    z.object({
      id: z.union([z.number(), z.string()]),
      title: z.string(),
      absolute_url: z.string(),
      updated_at: z.string().nullish(),
      content: z.string().nullish(),
      location: z.object({ name: z.string().nullish() }).nullish(),
      metadata: z.array(z.object({ name: z.string(), value: z.unknown() })).nullish(),
    }),
  ),
  meta: z.object({ total: z.number() }).nullish(),
});

function decodeContent(content: string | null | undefined): string {
  if (!content) return "";
  const unescaped = content
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
  return stripHtml(unescaped);
}

export const greenhouseCollector: JobCollector = {
  kind: "greenhouse",

  async collect({ boardToken, cursor, budget }: CollectContext): Promise<CollectResult> {
    if (!budget.spend()) return { jobs: [], nextCursor: cursor };

    const offset = cursor ? Number(cursor) : 0;
    const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(boardToken)}/jobs?content=true`;

    const raw = await fetchJson<unknown>(url);
    const parsed = boardSchema.safeParse(raw);
    if (!parsed.success) {
      throw upstreamError("Greenhouse returned an unexpected shape", parsed.error.issues);
    }

    const all = parsed.data.jobs;
    const slice = all.slice(offset, offset + PAGE_SIZE);

    const jobs: NormalizedJob[] = slice.map((job) => {
      const description = decodeContent(job.content);
      const location = job.location?.name ?? null;
      const salary = extractSalary(description);

      return {
        externalId: String(job.id),
        companyName: boardToken,
        title: job.title,
        normalizedTitle: normalizeTitle(job.title),
        location,
        normalizedLocation: normalizeLocation(location),
        isRemote: detectRemote(location, job.title, description.slice(0, 500)),
        employmentType: detectEmploymentType(job.title, description.slice(0, 1000)),
        seniority: detectSeniority(job.title),
        minExperienceMonths: extractMinExperienceMonths(description),
        salaryMin: salary.min,
        salaryMax: salary.max,
        salaryCurrency: salary.currency,
        description,
        applyUrl: job.absolute_url,
        postedAt: job.updated_at ?? null,
        skills: extractSkillsFromText(`${job.title} ${description}`),
      };
    });

    const nextOffset = offset + PAGE_SIZE;
    return { jobs, nextCursor: nextOffset < all.length ? String(nextOffset) : null };
  },
};
