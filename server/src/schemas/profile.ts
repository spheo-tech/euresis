import { z } from "zod";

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

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
export type ExperienceInput = z.infer<typeof experienceSchema>;
export type EducationInput = z.infer<typeof educationSchema>;
