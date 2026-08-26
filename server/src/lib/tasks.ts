export const TASK = {
  extractResume: "resume.extract",
  structureProfile: "profile.structure",
  collectSource: "source.collect",
  scoreJob: "job.score",
  scoreUser: "user.score",
  prepareApplication: "application.prepare",
  reconcile: "system.reconcile",
} as const;

export type TaskType = (typeof TASK)[keyof typeof TASK];

export type QueueTask =
  | { type: typeof TASK.extractResume; resumeId: string; page?: number }
  | { type: typeof TASK.structureProfile; resumeId: string }
  | { type: typeof TASK.collectSource; sourceId: string; cursor?: string }
  | { type: typeof TASK.scoreJob; jobId: string }
  | { type: typeof TASK.scoreUser; userId: string }
  | { type: typeof TASK.prepareApplication; userId: string; jobId: string }
  | { type: typeof TASK.reconcile };
