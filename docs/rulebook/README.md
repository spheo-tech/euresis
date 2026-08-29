# Rulebooks

Binding conventions for this codebase. They exist so that both humans and AI
agents can navigate and extend it by convention alone, without asking how things
are done here.

| Rulebook | Covers |
| --- | --- |
| [frontend.md](frontend.md) | `web/` — React Router v8, TypeScript, Tailwind |
| [backend.md](backend.md) | `server/` — Hono, TypeScript, Cloudflare Workers, Turso |
| [git.md](git.md) | Branches, commits, pull requests |

## Rules that apply everywhere

Four are non-negotiable across the whole repository, and each is stated in full
in the rulebook that owns it:

1. **[No explanatory comments](frontend.md#no-comments-non-negotiable)** — only
   `TODO`/`FIXME`/`HACK` markers and tooling directives. Meaning is carried by
   names, types, and structure; rationale lives in ADRs and commit messages.
2. **[No duplication](frontend.md#reusability-non-negotiable)** — second
   occurrence gets extracted, extensions beat clones, and an extraction deletes
   every copy it replaced.
3. **No file exceeds 150 lines.**
4. **[Kebab-case filenames](frontend.md#file-naming-non-negotiable)** in
   `web/` — filenames and directories only; exports keep their usual casing.

## Relationship to the ADRs

Rulebooks say *how we write code here*. [ADRs](../adr/) say *what we chose and
why*. When a rule exists because of a decision, it links to the ADR — and when a
decision is reversed, the rules that depended on it are updated in the same
change.
