import { z } from "zod";

export const profileDraftSchema = z.object({
  fullName: z.string().trim().min(1, "Add your name to continue").max(200),
  headline: z.string().trim().max(300),
  phone: z.string().trim().max(50),
  location: z.string().trim().max(200),
  totalExperienceMonths: z.number().int().min(0).max(960),
  skills: z.array(z.string().min(1).max(80)).max(200),
  preferredRoles: z.array(z.string().min(1).max(120)).max(20),
  preferredLocations: z.array(z.string().min(1).max(120)).max(20),
  minimumSalary: z.string(),
  currentSalary: z.string(),
});

export type ProfileDraft = z.infer<typeof profileDraftSchema>;
