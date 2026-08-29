import { z } from "zod";
import { linkSchema } from "@/schemas/profile";

export const parsedProfileSchema = z.object({
  fullName: z.string().nullable(),
  headline: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  location: z.string().nullable(),
  totalExperienceMonths: z.number().int().min(0).max(960).nullable(),
  links: z.array(linkSchema).max(20).default([]),
  skills: z.array(z.string().min(1).max(80)).max(120).default([]),
  experiences: z
    .array(
      z.object({
        organisation: z.string().max(200),
        title: z.string().max(200),
        location: z.string().nullable().default(null),
        startedOn: z.string().nullable().default(null),
        endedOn: z.string().nullable().default(null),
        isCurrent: z.boolean().default(false),
        summary: z.string().max(2000).nullable().default(null),
      }),
    )
    .max(40)
    .default([]),
  educations: z
    .array(
      z.object({
        institution: z.string().max(200),
        qualification: z.string().nullable().default(null),
        fieldOfStudy: z.string().nullable().default(null),
        startedOn: z.string().nullable().default(null),
        endedOn: z.string().nullable().default(null),
      }),
    )
    .max(20)
    .default([]),
});

export type ParsedProfile = z.infer<typeof parsedProfileSchema>;
