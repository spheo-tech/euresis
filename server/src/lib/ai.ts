import { z } from "zod";
import { execute, queryOne, type Db } from "@/db/client";
import { sha256Hex } from "@/lib/crypto";
import type { Env } from "@/lib/env";
import { internalError, quotaExhausted, upstreamError } from "@/lib/errors";
import { fetchJson } from "@/lib/http";
import { consume, hasBudget } from "@/lib/quota";

export type Sensitivity = "personal" | "public";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-120b";
const EMBEDDING_MODEL = "@cf/baai/bge-m3";

interface GenerateOptions<T> {
  db: Db;
  env: Env;
  sensitivity: Sensitivity;
  schema: z.ZodType<T>;
  system: string;
  user: string;
  kind: string;
  maxTokens?: number;
}

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
});

function extractJson(content: string): unknown {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = (fenced?.[1] ?? content).trim();
  const start = candidate.search(/[[{]/);
  if (start === -1) throw upstreamError("Model returned no JSON");
  const end = Math.max(candidate.lastIndexOf("}"), candidate.lastIndexOf("]"));
  if (end === -1) throw upstreamError("Model returned no JSON");
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    throw upstreamError("Model returned malformed JSON");
  }
}

export async function generateStructured<T>(options: GenerateOptions<T>): Promise<T> {
  const { db, env, sensitivity, schema, system, user, kind, maxTokens = 2048 } = options;

  if (sensitivity !== "personal" && sensitivity !== "public") {
    throw internalError("Sensitivity must be declared at the call site");
  }

  const cacheKey = await sha256Hex(`${kind}:${GROQ_MODEL}:${system}:${user}`);
  const cached = await queryOne<{ result: string }>(
    db,
    "SELECT result FROM ai_cache WHERE content_hash = ?",
    [cacheKey],
  );
  if (cached) {
    const parsed = schema.safeParse(JSON.parse(cached.result));
    if (parsed.success) return parsed.data;
  }

  if (!(await hasBudget(db, "groqRequests"))) {
    throw quotaExhausted("Daily AI budget exhausted");
  }

  const response = await fetchJson<unknown>(GROQ_URL, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.GROQ_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
      max_tokens: maxTokens,
    }),
    timeoutMs: 25_000,
  });

  await consume(db, "groqRequests");

  const completion = completionSchema.safeParse(response);
  if (!completion.success) throw upstreamError("Unexpected response from Groq");

  const parsed = schema.safeParse(extractJson(completion.data.choices[0]!.message.content));
  if (!parsed.success) {
    throw upstreamError("Model output failed validation", parsed.error.issues);
  }

  await execute(
    db,
    `INSERT INTO ai_cache (content_hash, kind, result, created_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (content_hash) DO NOTHING`,
    [cacheKey, kind, JSON.stringify(parsed.data), new Date().toISOString()],
  );

  return parsed.data;
}

export async function embed(db: Db, env: Env, text: string): Promise<number[] | null> {
  if (!(await hasBudget(db, "aiEmbeddings"))) return null;

  const input = text.slice(0, 2000);
  const result = (await env.AI.run(EMBEDDING_MODEL, { text: [input] })) as {
    data?: number[][];
  };

  await consume(db, "aiEmbeddings");

  return result.data?.[0] ?? null;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i += 1) {
    dot += a[i]! * b[i]!;
    normA += a[i]! * a[i]!;
    normB += b[i]! * b[i]!;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
