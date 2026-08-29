import type { QueueTask } from "@/lib/tasks";

export interface Env {
  ENVIRONMENT: string;
  APP_URL: string;

  TURSO_DATABASE_URL: string;
  TURSO_AUTH_TOKEN: string;
  GROQ_API_KEY: string;

  RESUMES: R2Bucket;
  TASKS: Queue<QueueTask>;
  AI: Ai;
}

export type AppBindings = {
  Bindings: Env;
  Variables: {
    userId?: string;
  };
};
