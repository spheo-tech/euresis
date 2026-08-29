# Web Rulebook

Rules for `web/`, the web application (React Router v8, TypeScript, Tailwind — see [ADR-0004](../adr/0004-frontend-react-router-v8.md)). These exist so both humans and AI agents can navigate the codebase by convention alone.

---

## No comments (non-negotiable)

**Explanatory comments and JSDoc blocks are not written in this codebase.** Not in `web/`, not in `server/`, not in config or infrastructure files. A pull request that adds one does not pass review.

Allowed, and only these:

| Allowed | Example |
|---|---|
| Actionable markers | `// TODO: …`, `// FIXME: …`, `// HACK: …` |
| Tooling directives | `// eslint-disable-next-line …`, `// @ts-expect-error …` |

Everything else — describing what a component does, why a prop exists, what a block is for, `/** … */` blocks above functions — is removed.

Code carries its meaning through names, types, and structure. If a reader needs prose to follow it, the fix is to rename the thing, split the component, or extract a named hook — not to explain it in place.

Knowledge that genuinely cannot live in code still gets written down, just not beside the code: a non-obvious constraint or tooling gotcha goes in [CLAUDE.md](../../CLAUDE.md) or [docs/quickstart.md](../quickstart.md), a decision and its rationale goes in an [ADR](../adr/), and the reason for a specific change goes in the commit message.

---

## File naming (non-negotiable)

**Every file in `web/` is named in `kebab-case`.** Components, hooks, utilities,
types, static data, and route modules alike.

| Kind | File | Exports |
|---|---|---|
| Component | `profile-fields.tsx` | `ProfileFields` |
| UI primitive | `multi-select-field.tsx` | `MultiSelectField` |
| Hook | `use-profile-draft.ts` | `useProfileDraft` |
| Data | `profile-options.ts` | `LOCATION_OPTIONS` |

Only the *filename* is kebab-case — exports keep their conventional casing, so a
component is still `PascalCase` and a hook still starts with `use`. A file named
`ProfileFields.tsx` or `useProfileDraft.ts` fails review.

**Directories are kebab-case too**, so a feature folder is `components/job-feed/`,
never `components/jobFeed/`.

React Router route modules keep the dot segments the framework gives them, and
stay kebab-case around them: `jobs.$id.apply.tsx`, `register.review.tsx`.

The reason is that Windows and macOS treat `Button.tsx` and `button.tsx` as the
same file while Linux and CI do not, so a casing-only rename goes unnoticed
locally and breaks the build on CI. One casing convention removes that class of
bug, and removes the per-file judgement call.

---

## Global

- **One file = one responsibility.** Don't mix UI, logic, types, and constants in one file.
- **Color theme (web):** dark black background, green primary text, gray secondary text. Use the design tokens defined in `app.css` `@theme`:
  - `text-primary` / `bg-primary` — brand green, for headings, accents, links, buttons
  - `text-secondary` — neutral gray, for paragraphs, supporting copy, and secondary text
  - `bg-background` — dark black
  - Never hardcode hex colors or ad-hoc grays for these roles — use `text-secondary` rather than `text-primary/60` or a raw `text-gray-*` for body text. New sections default to the dark theme with green headings and gray paragraphs.
  - Because the brand primary is green, it reads as "success" by default. Semantic feedback states (success, warning, error) get their own tokens and must be visually distinct from `primary`, so a confirmation is never indistinguishable from ordinary UI.
- **Mobile first (non-negotiable):** every screen is designed at 320–430 px first, then widened. This is not "it doesn't break on a phone" — the phone layout is the default and the desktop layout is the enhancement.
  - Unprefixed Tailwind classes are the mobile layout. `sm:`/`md:`/`lg:` only ever *add* to it. Writing a desktop layout and then patching it with `max-*` variants is backwards and fails review.
  - Single column by default; multi-column only above `md`.
  - Tap targets are at least 44 px.
  - Inputs declare the right `type` and `inputmode` so mobile keyboards are correct. A numeric field is never a bare text input.
  - Test at 320 px before requesting review. Horizontal scrolling at that width is a bug.
- **Typography:** Poppins is the only font, used everywhere. Set it once globally (the `--font-sans` theme token in `app.css`, loaded via the Google Fonts link in `root.tsx`) and inherit it — never hardcode a different font-family or a per-component font on any element.

---

## Reusability (non-negotiable)

Repeated code and repeated functionality are defects, not style preferences. Both fail review.

- **Search before you write.** Before adding a component, hook, util, type, or constant, grep `components/`, `hooks/`, `data/`, and `types/` for something that already does it. Writing a second implementation of something that exists is the most expensive mistake in this codebase — reuse it, or extend it so both callers share it.
- **Second occurrence = extract.** The first time you write something, write it inline. The second time you need the same markup, logic, or literal, stop and extract it into a shared component/hook/constant, then update the first caller to use it. Never let a third copy exist.
- **Extend, don't clone.** Needing a variant of an existing component is never a reason to copy it into a new file and tweak it. Add a prop or a variant to the original. `UserCard` and `UserCardCompact` as separate files with duplicated markup is a bug.
- **No copy-pasted JSX.** Repeated blocks that differ only in text, icon, or link are data, not markup — move the varying parts into an array in `app/data/` and `.map()` over a single component. Three cards written out three times is three places to fix a bug.
- **Repeated logic becomes a hook.** Any stateful or effectful logic used by more than one component (fetching, debouncing, media queries, form wiring, local storage) moves to `app/hooks/` as a `use*` hook. Duplicated `useEffect` bodies across components fail review.
- **Repeated pure logic becomes a util.** Formatting, parsing, sorting, validating, deriving — one function, one place, imported everywhere. Never inline the same transform in two components.
- **Constants are declared once.** Any string, number, URL, key, or option list used in more than one place lives in `app/data/` and is imported. Duplicated magic values (a route path, a query key, a breakpoint, a label) are how the two copies drift apart.
- **Types are composed, not retyped.** Derive from the source of truth with `Pick`, `Omit`, `Partial`, and `z.infer` rather than hand-writing a second interface with the same fields. Two definitions of the same shape will disagree eventually.
- **Repeated styling becomes a component or a variant.** The same long Tailwind class string appearing in multiple places means a missing `components/ui/` primitive (or a variant on an existing one). Don't copy class lists between files.
- **Shared primitives live in `components/ui/`.** The moment a feature component is used by a second feature, it moves out of `components/<feature>/` and into `components/ui/`. It does not get copied.
- **Leave no duplicate behind.** When you extract something, delete every copy it replaced in the same change. An extraction that leaves the old copies in place has made things worse.
- **The one exception:** two things that merely look alike today but answer to different requirements are not duplication — forcing them into one abstraction couples unrelated features. Reuse identical *functionality*, not coincidental resemblance. If you skip an extraction for this reason, say why in the PR.

---

## Application

- **API calls:** only `createQuery` / `createMutation` from `react-query-kit`. Never raw `useQuery` / `useMutation` in components.
- **Types and API calls never share a file.** An `api/` module holds `createQuery` / `createMutation` factories and nothing else — the request and response shapes it uses are declared in `app/types/` and imported. An `interface` declared beside a fetcher is a type that no second caller can find, so the next caller writes it again.
- **Domain types are grouped by domain**, one file each (`types/profile.ts`, `types/jobs.ts`, `types/applications.ts`, `types/auth.ts`), and are composed from the source of truth with `Pick`, `Omit`, `Partial`, and `z.infer` rather than hand-written twice. A request type is derived from the entity it updates, never retyped alongside it.
- **Component prop interfaces stay with their component.** A `*Props` shape has exactly one consumer, so co-locating it is correct — it is not an exception to the rule above. The moment a second file needs it, it moves to `app/types/`.
- **Zod schemas live in `app/schemas/`**, never in `app/types/` and never inline in a route. A schema is runtime code that happens to produce a type; `types/` holds declarations that vanish at build time. Infer the type from the schema (`z.infer`) and import it from there rather than declaring the shape a second time.
- **State:** prefer local state or URL params. Zustand only for true global state.
- **Components:** small, focused, typed props. No business logic or API calls inside queries.
- **File size cap:** no file exceeds **150 lines**. When a component grows past that, split it into smaller focused components, each in its own file — one file = one visual/behavioral responsibility (a panel, a list item, a control).
- **Component location:** co-locate a feature's components in a `components/<feature>/` folder (e.g. `components/hero/`). Truly shared primitives (e.g. `Button`) live in `components/ui/`.
- **Non-component files** are not kept beside components — they go in app-level shared folders:
  - hooks → `app/hooks/`
  - constants/static data → `app/data/`
  - types → `app/types/`
  - Zod schemas → `app/schemas/`
  - Never inline them in component files. Import them with the `~/*` alias (`~/data/...`, `~/hooks/...`, `~/types/...`), not deep relative paths.
- **Animations:** use `framer-motion` for transitions/entrances. Keep each animation's config local to the component it animates.
- **Error handling:** reusable `<LoadingScreen/>` / `<ErrorScreen/>`; always toast on mutation success/error.
- **Forms:** `react-hook-form` + Zod only. No per-field `useState`.
- **Performance:** memoize with `React.memo` / `useMemo` / `useCallback`; avoid creating new objects/functions inline in JSX.
- **Styling:** Tailwind CSS.
