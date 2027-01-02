# AGENTS.md

Control contract for this repository, the public portfolio at `naufalrf.net`.

## Status

- The Astro archive design is live since 31 December 2026. Cloudflare Pages builds `main`, so **a push to `main` deploys production**. Check the deployed commit in Pages instead of trusting a hash in a document.
- Production deployment is a separate decision by the owner. An approved design, a passing gate or a review never implies permission to push, merge or deploy.
- The playable portfolio lives in the separate `apps/3d-astro` repository at `3d.naufalrf.net`. Keep it, its domain and its Git pin intact.

## 1. Project context

- **Purpose:** serve the public portfolio, its contact, booking and guestbook flows, and the N.A.U. assistant.
- **Architecture:** Astro 5 server output with Astro components and small client scripts. There is no React or other UI framework. All content, writes and AI answers go through the Admin public API. This app never connects to the database or the RAG service.
- **Design:** a light paper archive with dark green, brass and orange. [DESIGN.md](DESIGN.md) describes it.
- **Critical domains:** SEO metadata, Admin API compatibility, privacy of visitor data, honest results for every write.

Read [architecture](docs/ARCHITECTURE.md), [implementation rules](docs/ASTRO_IMPLEMENTATION.md) and [API contracts](docs/API_CONTRACTS.md) before changing behaviour. Each historical review in `docs/` says so in its first lines.

## 2. Technology baseline

- **Framework:** Astro 5, `@astrojs/cloudflare` for Pages, `@astrojs/node` for the VPS fallback.
- **Language:** TypeScript. Content views are `.astro` files.
- **Styling:** plain CSS in `src/styles/`, loaded in the order set by `BaseLayout.astro`. No Tailwind and no shared token package.
- **Package manager:** Bun, pinned in `package.json`, `wrangler.toml` and `Dockerfile`.
- **Version policy:** use versions resolved from `package.json` and `bun.lock`; never guess from memory.

## 3. Commands

| Task | Command |
|---|---|
| Install | `bun install --frozen-lockfile` |
| Develop | `bun run dev` |
| Type check | `bun run check` |
| Unit tests | `bun run test` |
| Acceptance tests | `bun run acceptance` |
| Everything above except install and dev | `bun run gate` |
| Build | `bun run build` (Node), `CF_PAGES=1 bun run build` (Cloudflare) |

Run `bun run gate` before handing over a change. [Quality gates](docs/QUALITY_GATES.md) lists what it proves. There is no lint command. Plain `bun test` also picks up a historical test that fails on purpose, so use `bun run test`.

## 4. Git workflow rules

- **Branch strategy:** not codified locally; default to the user's current branch unless instructed otherwise
- **Review flow:** not codified locally; do not assume auto-PR work
- **Auto-commit:** forbidden unless the user explicitly asks
- **Auto-push:** forbidden unless the user explicitly asks
- **Push identity:** use only the user's identity
- **Co-authors:** forbidden unless the user explicitly asks otherwise. No assistant attribution or alternate authorship metadata.
- **Ignored local agent artifacts:** inherit the root policy when checked out in the monorepo; a standalone checkout should ignore local `.agents/`, `.agent-workspace/`, `.agent-review/`, `.evals/`, `.reviews/` and `.opencode/` artifacts.

## 5. Evidence and ownership

- Keep `docs/archive-evidence/` and `prototype/archive/` intact. They are the only copies of the approved design study and its reviews, exist only on the owner's machine and are ignored by Git. Never commit, move or delete them without the owner's consent.
- Codex owns implementation. Claude reviews architecture and visuals, Kiro reviews acceptance, Astra reviews strategy and content, Orca coordinates handoff. OMP is restricted to authorized office work and excluded from this personal project. One writer per file. Do not redispatch a task you are working on.
- Frozen interfaces need an explicit change request and regression evidence. See [change control](docs/CHANGE_CONTROL.md).

## 6. Agent behaviour

- Read this file first. In the monorepo, also read `../../AGENTS.md`, `../../PROGRESS.md` and the relevant design and context files. In the standalone repository, use this file and `DEPLOYMENT.md`.
- Do not guess missing API contracts, SEO requirements or design rules that are not evidenced in repository files.
- Keep changes scoped to this app unless an Admin contract or shared rule requires a cross-app update.
- Preserve existing behaviour unless the user asks for a change or a documented contradiction must be repaired.
- When a task reveals durable knowledge, update this file, the affected document in `docs/` and shared `../../.context/` when present.
- Append a factual entry to `../../PROGRESS.md` when present.

## 7. Authority order

1. this file
2. root `AGENTS.md` when this app is checked out in the monorepo
3. shared `.context/` when present
4. explicit user instruction that does not contradict verified project truth
5. repository code, manifests, env examples and configs in this app

## 8. Hard-won rules

- **Cloudflare Workers reject `fetch` with `redirect: 'error'`.** Every server-side request to Admin or a signed file goes through `src/services/server/upstream.ts`, which asks for `manual` and rejects redirects itself. The option works in Node and in the browser, so only the workerd gate catches the mistake.
- **Cloudflare replaces the body of 502 and 504 responses.** Answer every upstream failure with 503, or the error code never reaches the visitor.
- **`git stash` is shared by all worktrees of a repository.** Never use it while another worktree is active; commit to a branch instead.

## 9. Project rules

Content and pages

- `src/lib/api.ts` is the only client for content reads and `src/services/server/config.ts` the only reader of environment variables. `src/lib/payload.ts` validates what Admin returns.
- An empty collection, a missing record and a failed read are three different results with different messages. Never fill a failed read with invented content.
- CMS dates can be free text such as `2023 - 2024`. Use the helpers in `src/lib/utils.ts` and `src/lib/records.ts`, which format in Jakarta time. Do not parse a CMS date with `new Date()` in a component.
- Project text is Markdown or plain text, rendered by `src/components/Prose.astro`. It does not render Tiptap JSON.
- Keep titles, canonical links, structured data, feeds and legacy redirects working when a route changes. Redirects live in `src/lib/routes.ts`.

Writes and privacy

- The browser only calls same-origin routes under `/api/`. Keep server credentials out of browser imports, and keep visitor details, tokens and slot IDs out of URLs, logs and telemetry.
- Never claim success when the outcome is unknown, and never repeat a write automatically. A pending booking is not a confirmed one. Never show test times as real availability.
- Guestbook sign-in is a PKCE exchange that ends in an HttpOnly cookie. Nothing about the visitor's identity is stored in `localStorage` or `sessionStorage`. Admin publishes a note as soon as it is posted.
- Turnstile widgets stay hidden until the visitor starts typing. Keep the submit button disabled until a token exists.
- Browser events go through `src/lib/analytics.ts` and the closed list in `src/features/telemetry/policy.ts`. They are sent only when the address in the browser matches the host of `SITE_URL`, and never with Do Not Track or Global Privacy Control.

Interface

- N.A.U. is one dialog, opened by the launcher on every page except `/chat`, which shows the same dialog in the page. It asks the AI through `/api/rag/chat`. When the AI cannot answer, it says so and labels its prewritten reply as fixed. It sends nothing to Naufal without an explicit Confirm. **Clear chat** drops the messages and the session ID, and is disabled while a confirmed request has no result.
- Only the launcher and the route cover persist across in-site navigation. Every other element is replaced, so bind listeners again on `astro:page-load` or look elements up when they are needed.
- Sound is optional, off by default and stored as `archive:sound`. There is no ambient audio.
- There is no live cursor presence on this site.
- This app does not use `Astro.session`. Before using it, declare the Cloudflare `SESSION` KV binding and verify the Pages runtime.
- Add a short rule here when a task reveals a recurring quirk, contract caveat or design constraint.
