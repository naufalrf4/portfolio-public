# AGENTS.md

Authoritative AI control contract for this repository.

## nauatdev archive · Astro rebuild approved locally

The playable version has moved to the independent `apps/3d-astro` submodule and `3d.naufalrf.net`. Keep it, its production domain and its Git pin intact. The old game review at the top of `prototype/` is historical. The new Public study lives only in `prototype/archive/`.

- On `rebuild/astro-from-scratch`, read [scope](docs/PROJECT_SCOPE.md), [plan](docs/MASTER_IMPLEMENTATION_PLAN.md) and [change control](docs/CHANGE_CONTROL.md) before acting. Existing visual and section rules describe the baseline until an approved Public-specific replacement exists.
- P0 planning approved conditionally. Read [verification](docs/P0_VERIFICATION.md). The owner approved the archive direction and local Astro implementation on 2026-12-30. Production deployment remains a separate decision.
- Follow the [revised navigation](docs/NAVIGATION.md). AR-08 shows verified CMS projects in Work, collaboration in About and both channels in `/contact`. The guide is the only floating companion. Preserve legacy aliases. Never use fixture times as actual availability or treat a pending booking as confirmed.
- Use [the archive review guide](prototype/archive/README.md). Run `node prototype/archive/serve.mjs` from Public for the portable catalogue or set `ADMIN_API_URL=https://admin.naufalrf.net` on that local command for approved read-only data. Rebuild with `bun prototype/archive/tools/pack.mjs` and refresh `docs/archive-evidence/ar08/`. Keep `docs/archive-evidence/p1/`, `docs/archive-evidence/ar06/` and `docs/archive-evidence/ar07/` intact. The pixel clock adapts the owner's supplied device art for review only. Public visitor images and CV pages belong only to the connected review. The similarly named commands one level above target the old game.
- Verify the current production source before touching Astro. At the archive audit, Pages served 9abcb74 while the parent pinned eb9e9c6. Preserve the newer work and any local files. The owner authorized local Public and Admin security changes only after approval of the visual candidate. Production deployment is a separate decision.
- Codex owns implementation. Claude reviews architecture and visuals, Kiro reviews acceptance, Astra reviews strategy and content, Orca coordinates handoff. OMP is restricted to authorized office work and excluded from this personal project. One writer per file. Do not redispatch this task.
- Follow [API contracts](docs/API_CONTRACTS.md) and [quality gates](docs/QUALITY_GATES.md). Keep authentication data out of telemetry and server credentials out of browser imports. Require explicit change requests and regression evidence for frozen interfaces.

## 1. Project Context

- **Name:** `apps/public-astro`
- **Purpose:** serve the public portfolio experience and AI chat entrypoint
- **Architecture:** Astro 5 site with server-rendered Astro components, small client scripts and API consumption from Admin, including an Admin-proxied RAG chat flow
- **Execution Model:** runs independently from `apps/public-astro`; all server-side content and chat requests go through Admin APIs
- **Critical Domains:** dark-first design system parity, SEO metadata, Admin public API compatibility, chatbot integration

## 2. Technology Baseline

- **Framework:** Astro 5.18.2 with React 19.3.1 at eb9e9c6 (bun.lock)
- **Runtime:** Bun
- **Language:** TypeScript
- **Styling:** app-owned CSS layers with shared dark-first design tokens and archive motion rules
- **Package Manager:** Bun via `bun.lock`
- **Version Policy:** use versions resolved from `package.json` and `bun.lock`; never guess from memory
- **State Management:** Astro page data plus small app-local browser state where interaction requires it
- **Database / ORM:** none directly; consume Admin APIs only
- **Testing Stack:** `bun run check`, `bun test src`, and `bun run build`. P0 evidence remains separate under `docs/evidence/`.

## 3. Architecture and Structure Rules

- Stay API-only for content; this app must not connect directly to the database.
- Keep content reads aligned with Admin public endpoints instead of duplicating backend logic.
- Preserve the dark-first design system from `@naufalrf/design-tokens` and page/section sequencing.
- Keep SEO metadata, structured data, and page discoverability intact when editing routes.

## 4. Operational Command Set

- **Install:** `bun install`
- **Dev:** `bun run dev`
- **Build:** `bun run build`
- **Test:** no dedicated automated test command is defined in `package.json`
- **Lint:** no lint command is defined in `package.json`

## 5. Git Workflow Rules

- **Branch Strategy:** not codified locally; default to the user's current branch unless instructed otherwise
- **Review Flow:** not codified locally; do not assume auto-PR work
- **Auto-Commit:** forbidden unless the user explicitly asks
- **Auto-Push:** forbidden unless the user explicitly asks
- **Push Identity:** use only the user's identity
- **Co-Authors:** forbidden unless the user explicitly asks otherwise
- **Ignored Local Agent Artifacts:** inherit the root policy when checked out in the monorepo; standalone checkout should ignore local `.agents/`, `.agent-workspace/`, `.agent-review/`, `.evals/`, `.reviews/`, and `.opencode/` artifacts.

## 6. Agent Behavior

- Read this file first. When checked out in the monorepo, also read `../../AGENTS.md`, `../../PROGRESS.md`, and relevant design/context files. In the standalone repo, use this file and `DEPLOYMENT.md`; parent-relative files are not present.
- Do not guess missing API contracts, SEO requirements, or design rules that are not evidenced in repo files.
- Keep changes scoped to this app unless an Admin contract or shared rule explicitly requires a cross-app update.
- Preserve existing behavior unless the user asks for a change or a documented contradiction must be repaired.
- Update shared `../../.context/` when present, and this file when a task reveals durable public-site knowledge.
- Append a factual entry to `../../PROGRESS.md` when present; standalone milestones belong in the relevant repo documentation.
- Do not add co-author trailers, assistant attribution, or alternate authorship metadata on the user's behalf.
- Run `bun run build` after meaningful code changes and explicitly note that lint/test commands are not defined when relevant.

## 7. Authority Order

1. this file
2. Root `AGENTS.md` when this app is checked out in the monorepo
3. Shared `.context/` when present
4. explicit user instruction that does not contradict verified project truth
5. repository code, manifests, env examples, and configs in this app

## 8. Self-Learn and Learned Rules

- Self-learn: add a short factual rule here when a task reveals a recurring public-site quirk, API contract caveat, or design constraint.
- `src/lib/api.ts` is the authoritative Admin API client for public content reads.
- Legacy `NeuButton.tsx` and other Neu* components have already been renamed to Card/Button/Badge/Input/Textarea; no phase2 carryover file remains in `src/components/shared/`.
- `src/pages/api/auth/guestbook-start.ts` redirects through Admin sign-in and auth completion. No local auth/sync route exists.
- Project detail `content` from Admin may arrive as plain text/markdown or serialized Tiptap JSON, so public renderers must support both formats safely.
- Public project detail pages now consume only the simplified slug contract (`summary`, `description`, `content`, `images`) and must not depend on legacy `contexts` payloads.
- Public contact and booking flows go through local Astro API proxies (`src/pages/api/contact.ts`, `src/pages/api/bookings.ts`, `src/pages/api/bookings/available.ts`) so the browser never depends on the Admin base URL directly.
- Below the `lg` breakpoint the N.A.U. launcher opens the responsive drawer above mobile navigation. At `lg` and wider it toggles the floating panel. The dedicated `/chat` page renders one full-size assistant and hides the global launcher.
- Sound effects are optional and default off. `SoundButton` in the shared masthead controls the local `archive:sound` preference. The sound layer uses short local interface cues and never starts ambient audio automatically.
- Public AI chat stays same-origin in the browser through `src/pages/api/rag/chat.ts`; the Astro route calls the Admin public RAG proxy over `ADMIN_API_URL`, and only Admin calls the private RAG service. Never expose a raw RAG hostname or service token to this app.
- Public currently does not call Astro's server `Astro.session` API; if adding it, configure the Cloudflare `SESSION` KV binding in Wrangler and verify the Pages runtime.
- The legacy Guestbook return opens `/#guestbook`. The current query and local-storage handoff is a release blocker documented in [P0 privacy evidence](docs/archive-evidence/p0/privacy.md). Keep clean fragment navigation in the new interface. Do not reproduce the credential transport or share the 3D audience.
- Guestbook local storage is display state only; posting now depends on the short-lived `guestbook_token` returned by Admin auth completion, not on the stored email alone.
- Shared Turnstile widgets on the public site stay hidden until the user starts typing; keep submit enforcement intact, but do not show the CAPTCHA shell or extra helper copy before interaction.
- Sticky sub-bars in the public app (project filters, about tabs) should sit below the sticky navbar with a `top-20` offset and a blurred supporting surface so they do not collide with the `h-16` navigation shell.
- Public relative-time displays should use the shared Jakarta-aware helpers in `src/lib/utils.ts`; do not reintroduce raw `new Date()` display math for guestbook/chat/project timestamps.
- The homepage guestbook list now follows a compact legacy-style marquee strip instead of stacked cards; keep the CTA separate and preserve the compact repeated-pill presentation.
- With Astro `ClientRouter` enabled, React islands that depend on the current pathname must derive it from the browser and resync on `astro:page-load`; a one-time `Astro.url.pathname` prop will go stale after client-side navigation.
- Public first-party analytics now go through the local Astro proxy route `src/pages/api/analytics.ts`; keep browser telemetry same-origin and forward source headers to Admin instead of posting directly to the Admin hostname from the browser.
- Send page views, clicks and conversions through `src/lib/analytics.ts`. Strip queries and fragments from URLs, including URLs embedded in labels and IDs. Preserve ordinary label punctuation and suppress the request referrer.
- The shared Presence route is reverse-proxied under `/presence`; health checks must replace the final `/ws` with `/health` while preserving that prefix, or the client will stop before opening its WebSocket.
- `astro.config.mjs` selects Cloudflare only when `CF_PAGES=1`; normal builds use `@astrojs/node` standalone for the parent's VPS rollback service. `Dockerfile` builds this repo independently for the VPS fallback runtime.
