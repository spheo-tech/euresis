# Git Rulebook

Rules for branches, commits, and pull requests. These exist so both humans and AI agents can work in this repository by convention alone, and so the history stays readable long after the context is forgotten.

The history is documentation. It is the one place where the *reason* for a change is recorded, since [the code carries no explanatory comments](frontend.md#no-comments-non-negotiable). Treat it accordingly.

---

## Branches

- **`main` is always deployable.** Never commit directly to it.
- **One branch per unit of work**, named `<type>/<short-kebab-summary>`:

  | Prefix | For |
  |---|---|
  | `feat/` | New capability |
  | `fix/` | Bug fix |
  | `refactor/` | Behaviour-preserving change |
  | `docs/` | Documentation and ADRs |
  | `chore/` | Tooling, dependencies, config |

  Examples: `feat/greenhouse-collector`, `fix/duplicate-job-scoring`, `docs/adr-ai-provider`.

- **Branch from current `main`**, and rebase on `main` rather than merging it in. Keep history linear.
- **Delete the branch after merge.**

---

## Commits

Format is [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>
```

- **Type** is one of the branch prefixes above, plus `test`, `perf`, `style`, `build`, `ci`.
- **Scope** is the area touched: `web`, `server`, `db`, `collectors`, `docs`, or a feature name.
- **Subject** is imperative mood, lower case, no trailing period, under ~70 characters. "add greenhouse collector", not "added" or "Adds".
- **Body** explains **why**, not what. The diff already shows what changed. If the change is not self-evident, the body is where the reasoning lives — it is the closest thing this codebase has to a comment.
- **Breaking changes** are marked `feat(server)!:` and explained under a `BREAKING CHANGE:` footer.

### Atomic commits

- **One logical change per commit.** A commit that fixes a bug *and* renames a file *and* bumps a dependency is three commits.
- **Every commit builds and passes tests.** Someone bisecting the history should never land on a broken commit.
- **Never mix a refactor with a behaviour change.** Reviewing a diff where the formatting moved and the logic changed at the same time is how bugs get approved.
- **Never commit commented-out code.** Git already remembers it — delete it.

### Example

```
feat(collectors): add greenhouse job collector

Greenhouse paginates without a stable cursor, so the collector
persists the last-seen job id rather than an offset. An offset
would re-fetch or skip rows when postings are removed mid-sync.

One invocation handles one page to stay within the 50-subrequest
limit (ADR-0003).
```

---

## Pull requests

- **Every change reaches `main` through a PR**, including your own.
- **PRs are small.** A PR that touches thirty files is a PR that gets rubber-stamped. Split it.
- **The description states the why**, links the relevant ADR or issue, and calls out anything a reviewer would otherwise have to discover.
- **Say what you did not do.** Deliberately skipped an extraction because two things merely resemble each other? [The reusability rules require you to say so in the PR](frontend.md#reusability-non-negotiable).
- **Squash-merge** into `main`, with a final message that follows the commit format above. The branch's intermediate commits do not need to survive.
- **CI must be green.** Never merge on a red build, and never disable a check to get past it.

### Review checklist

Before requesting review, confirm against the rulebooks:

- [ ] No explanatory comments or JSDoc added
- [ ] No file exceeds 150 lines
- [ ] Nothing duplicated — searched for an existing implementation first
- [ ] Every extraction deleted the copies it replaced
- [ ] Types composed from the source of truth, not hand-retyped
- [ ] (server) `domain/` imports no framework or platform types
- [ ] (server) Work is resumable and idempotent
- [ ] (web) API access goes through `createQuery` / `createMutation`
- [ ] Decisions worth remembering are in an ADR, not only in the PR thread

---

## What never enters the repository

- **Secrets.** No tokens, keys, connection strings, or `.env` files. Server secrets live in Wrangler secrets. A secret that lands in history is compromised — rotate it, do not merely revert it.
- **Generated artifacts.** `node_modules/`, `dist/`, `build/`, `.wrangler/`, coverage output.
- **Large binaries.** No datasets, database dumps, or scrape captures beyond the small fixtures the collector tests need.
- **Personal data.** Real scraped profiles or contact records never go in fixtures. Anonymize them.

---

## History

- **Never force-push `main`.** Force-pushing your own unmerged branch is fine.
- **Never rewrite history that someone else has pulled.**
- **Revert with `git revert`**, not by rewriting. A revert is itself a documented decision.
