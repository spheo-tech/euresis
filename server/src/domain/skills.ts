import { normalizeText } from "@/domain/normalize";

const ALIASES: Record<string, string> = {
  js: "javascript",
  "node": "node.js",
  nodejs: "node.js",
  "node js": "node.js",
  ts: "typescript",
  reactjs: "react",
  "react.js": "react",
  "react js": "react",
  nextjs: "next.js",
  "next js": "next.js",
  vuejs: "vue",
  "vue.js": "vue",
  postgres: "postgresql",
  psql: "postgresql",
  mongo: "mongodb",
  "golang": "go",
  "c sharp": "c#",
  csharp: "c#",
  "dot net": ".net",
  dotnet: ".net",
  k8s: "kubernetes",
  gcp: "google cloud",
  "amazon web services": "aws",
  ml: "machine learning",
  ai: "artificial intelligence",
  "rest api": "rest",
  restful: "rest",
  tailwindcss: "tailwind css",
  "tailwind": "tailwind css",
};

const KNOWN_SKILLS: readonly string[] = [
  "javascript", "typescript", "python", "java", "go", "rust", "ruby", "php", "c#", "c++", "kotlin",
  "swift", "scala", "elixir", "dart",
  "react", "next.js", "vue", "angular", "svelte", "react native", "flutter", "html", "css",
  "tailwind css", "redux", "react query",
  "node.js", "express", "nestjs", "hono", "django", "flask", "fastapi", "spring", "spring boot",
  "rails", "laravel", ".net", "graphql", "rest", "grpc", "websockets",
  "postgresql", "mysql", "mongodb", "redis", "sqlite", "dynamodb", "elasticsearch", "cassandra",
  "prisma", "drizzle", "sql",
  "aws", "azure", "google cloud", "cloudflare", "docker", "kubernetes", "terraform", "ansible",
  "jenkins", "github actions", "ci/cd", "linux", "nginx",
  "machine learning", "artificial intelligence", "deep learning", "tensorflow", "pytorch",
  "pandas", "numpy", "nlp", "llm", "langchain",
  "git", "jira", "agile", "scrum", "kafka", "rabbitmq", "microservices", "testing", "jest",
  "playwright", "cypress", "vitest", "figma",
];

const KNOWN_SET = new Set(KNOWN_SKILLS);

export function canonicalSkill(raw: string): string {
  const normalized = normalizeText(raw);
  if (!normalized) return "";
  return ALIASES[normalized] ?? normalized;
}

export function extractSkillsFromText(text: string): string[] {
  if (!text) return [];

  const haystack = ` ${normalizeText(text)} `;
  const found = new Set<string>();

  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`).test(haystack)) {
      found.add(skill);
    }
  }

  for (const [alias, canonical] of Object.entries(ALIASES)) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`).test(haystack)) {
      found.add(canonical);
    }
  }

  return [...found];
}

export function isKnownSkill(skill: string): boolean {
  return KNOWN_SET.has(canonicalSkill(skill));
}
