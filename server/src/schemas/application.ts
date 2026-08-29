import { z } from "zod";
import type { ApplicationAnswer } from "@/types/application";

export const answerSchema = z.object({
  questionId: z.string(),
  question: z.string(),
  answer: z.string().max(5000),
  source: z.enum(["profile", "ai", "user"]),
  required: z.boolean().default(false),
}) satisfies z.ZodType<ApplicationAnswer, unknown>;

export const answersUpdateSchema = z.object({
  answers: z.array(answerSchema.pick({ questionId: true, answer: true })).max(50),
});

export type AnswersUpdateInput = z.infer<typeof answersUpdateSchema>;
