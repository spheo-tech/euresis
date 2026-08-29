import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email().max(320);

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(200);

export const registerSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name").max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
});

export const linkSchema = z.object({
  label: z.string().max(60),
  url: z.string().url().max(500),
});

export const experienceSchema = z.object({
  id: z.string().optional(),
  organisation: z.string().min(1).max(200),
  title: z.string().min(1).max(200),
  location: z.string().max(200).nullish(),
  startedOn: z.string().max(20).nullish(),
  endedOn: z.string().max(20).nullish(),
  isCurrent: z.boolean().default(false),
  summary: z.string().max(4000).nullish(),
});

export const educationSchema = z.object({
  id: z.string().optional(),
  institution: z.string().min(1).max(200),
  qualification: z.string().max(200).nullish(),
  fieldOfStudy: z.string().max(200).nullish(),
  startedOn: z.string().max(20).nullish(),
  endedOn: z.string().max(20).nullish(),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().min(1).max(200).nullish(),
  headline: z.string().max(300).nullish(),
  phone: z.string().max(50).nullish(),
  location: z.string().max(200).nullish(),
  totalExperienceMonths: z.number().int().min(0).max(960).optional(),
  links: z.array(linkSchema).max(20).optional(),
  skills: z.array(z.string().min(1).max(80)).max(200).optional(),
  preferredRoles: z.array(z.string().min(1).max(120)).max(20).optional(),
  preferredLocations: z.array(z.string().min(1).max(120)).max(20).optional(),
  minimumSalary: z.number().int().min(0).nullish(),
  currentSalary: z.number().int().min(0).nullish(),
  experiences: z.array(experienceSchema).max(40).optional(),
  educations: z.array(educationSchema).max(20).optional(),
});

export const preferencesSchema = z.object({
  autoPrepareEnabled: z.boolean().optional(),
  autoPrepareThreshold: z.number().int().min(0).max(100).optional(),
});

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

export const answerSchema = z.object({
  questionId: z.string(),
  question: z.string(),
  answer: z.string().max(5000),
  source: z.enum(["profile", "ai", "user"]),
  required: z.boolean().default(false),
});

export type ApplicationAnswer = z.infer<typeof answerSchema>;

export const answersUpdateSchema = z.object({
  answers: z.array(answerSchema.pick({ questionId: true, answer: true })).max(50),
});
