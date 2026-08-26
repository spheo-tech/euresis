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

const postingsSchema = z.array(
  z.object({
    id: z.string(),
    text: z.string(),
    hostedUrl: z.string(),
    applyUrl: z.string().nullish(),
    createdAt: z.number().nullish(),
    descriptionPlain: z.string().nullish(),
    description: z.string().nullish(),
    categories: z
      .object({
        location: z.string().nullish(),
        commitment: z.string().nullish(),
        team: z.string().nullish(),
      })
      .nullish(),
    lists: z.array(z.object({ text: z.string(), content: z.string() })).nullish(),
  }),
);

export const leverCollector: JobCollector = {
  kind: "lever",

  async collect({ boardToken, cursor, budget }: CollectContext): Promise<CollectResult> {
    if (!budget.spend()) return { jobs: [], nextCursor: cursor };

    const skip = cursor ? Number(cursor) : 0;
    const url = `https://api.lever.co/v0/postings/${encodeURIComponent(boardToken)}?mode=json&limit=${PAGE_SIZE}&skip=${skip}`;

    const raw = await fetchJson<unknown>(url);
    const parsed = postingsSchema.safeParse(raw);
    if (!parsed.success) {
      throw upstreamError("Lever returned an unexpected shape", parsed.error.issues);
    }

    const jobs: NormalizedJob[] = parsed.data.map((posting) => {
      const lists = (posting.lists ?? [])
        .map((list) => `${list.text}\n${stripHtml(list.content)}`)
        .join("\n\n");
      const description = [
        posting.descriptionPlain ?? stripHtml(posting.description),
        lists,
      ]
        .filter(Boolean)
        .join("\n\n")
        .trim();

      const location = posting.categories?.location ?? null;
      const salary = extractSalary(description);

      return {
        externalId: posting.id,
        companyName: boardToken,
        title: posting.text,
        normalizedTitle: normalizeTitle(posting.text),
        location,
        normalizedLocation: normalizeLocation(location),
        isRemote: detectRemote(location, posting.text, posting.categories?.commitment),
        employmentType: detectEmploymentType(
          posting.categories?.commitment,
          posting.text,
          description.slice(0, 1000),
        ),
        seniority: detectSeniority(posting.text),
        minExperienceMonths: extractMinExperienceMonths(description),
        salaryMin: salary.min,
        salaryMax: salary.max,
        salaryCurrency: salary.currency,
        description,
        applyUrl: posting.applyUrl ?? posting.hostedUrl,
        postedAt: posting.createdAt ? new Date(posting.createdAt).toISOString() : null,
        skills: extractSkillsFromText(`${posting.text} ${description}`),
      };
    });

    const nextCursor = parsed.data.length === PAGE_SIZE ? String(skip + PAGE_SIZE) : null;
    return { jobs, nextCursor };
  },
};
