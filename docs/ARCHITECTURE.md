# Public architecture

> Current Astro runtime contract: [ASTRO_IMPLEMENTATION.md](ASTRO_IMPLEMENTATION.md). The AR sections below preserve historical prototype evidence and review context.

## Baseline

Public is an independent Bun repository inside the integration shell. Read the [deployed revision](https://github.com/naufalrf4/portfolio-public/tree/9abcb743f66f526d8b1bbc472c23627f742cf7d0) for behavior. Its Astro 5.18.2 server output uses Cloudflare 12.6.13 when CF_PAGES=1, otherwise Node 9.5.5 standalone. Keep the existing Docker entry, Pages variables and Astro middleware. The app owns snapshots of the HTTP, contracts and token packages. Production Bun is pinned to 1.4.3. The old [baseline inventory](archive-evidence/legacy-ledger/ARCHITECTURE.md) describes the parent pin.

React 19.3.1 islands currently hydrate the hero on load, lower sections on visibility and the global scene at desktop sizes. ClientRouter persists the scene. Public main is missing the updated hero, mobile AI launcher, modal focus fixes and client analytics redaction. Use the deployed source for regression comparison.

## Ownership after approval

| Boundary | Responsibility |
|---|---|
| `src/pages`, `src/layouts` | SSR routes, fallbacks, SEO and accessible shell. Page code composes data and views. |
| `src/components`, `src/styles`, `src/assets/illustrations` | Accessible primitives, typography, Public-only semantic variables and editable diagrams. Retain Tailwind 4.3.3 and shared semantics. |
| `src/features` | Stateful React islands for chat, booking and account forms. Navigation and the guide each have one owner across Astro transitions. Static prose stays in Astro. |
| `src/services` | Server-only Admin client, typed adapters, request-scoped profile promise and separate browser client for local proxies. No database, private RAG calls or log credentials in browser imports. |
| `src/content` | Typed adapters for Admin publications and project sections. Original writing can use a local collection when approved articles exist. Keep current profile, project media and experience in Admin. |
| `src/engine`, `public/models` | Lazy native Three 0.185.1, camera, disposal, visibility guards, fallback and asset manifest. No scene fetches CMS data. |
| `src/motion` | CSS and SVG own simple state changes. Add GSAP only where a measured sequence needs interruption or scrubbing, retire overlapping Framer Motion 12.43.0 consumers first. |

Read About once per server request instead of once each for page, layout and footer. Isolate noncritical feed failures so unavailable Guestbook cannot suppress the entire landing page. An empty response, 404 and unavailable upstream have different user-facing states. Keep signed media out of HTML metadata, telemetry and long-lived caches. Preserve Jakarta date authority and the visitor's local timezone for submissions.

## Route ownership

Use one Communication Station document. The server selects the initial panel from the validated public URL. One client controller updates history and toggles both mounted forms. It must never move a draft, slot identifier, challenge, account detail or visitor input into navigation state. Production data helpers remain separate from the selector. A booking fetch is scoped to that channel. Reconcile the selected ID after refresh without replacing the form or implying confirmation. Cancel stale reads. Each real POST still needs a fresh, action-specific Turnstile proof.

Work uses CMS slugs only. Preserve the ordered three selections for Home and the featured flags for the longer Work showcase. Map obsolete folder paths to the archive. Publications uses stable public article identifiers and names the publisher beside each external link. The [navigation specification](NAVIGATION.md) and [compatibility cases](COMPATIBILITY_MATRIX.md) govern both delivery targets.

## Local review boundary

The standalone visual candidate is a separate static entry and local-only server. It shares no service worker, import path, production cookie or runtime dependency with Astro. Its controlled form responses and profile-based answers are clearly identified. A future production implementation must replace these with the [real interfaces](API_CONTRACTS.md).

### AR-08 data path

`serve.mjs` reads the optional `ADMIN_API_URL` once. In connected mode, `server/public.mjs` accepts fixed public GETs on the approved origin, validates shapes, limits requests and strips private URLs. `server/catalog.mjs` adapts records and identifies exact Worker images from the reviewed manifest. `content/data.js` maintains shared collection identities, optional source failures and abortable detail reads. Both modes use the same page renderers. Only the browser's same-origin read paths appear in the connected UI. The portable export embeds the audited catalogue and assets and denies connections in its content security policy.

### UI lifetime

The document owns navigation, the motion setting, the guide and the local clock. The router aborts the previous route before mounting another. A transition between Contact channels only changes selection and visibility. Filter state and scroll position belong to the relevant history entry. Assistant drafts, local guestbook notes and form fields stay in memory. No authorization or submission tokens exist in the prototype.

The reception and personnel pass use one local portrait. `features/identity.js` owns role timing and pointer sampling. Both color treatments reuse the same face and shirt matte, which needs retesting with any replacement photo. `features/personnel.js` owns the pass. `features/quick-profile.js` owns the short résumé. `features/toolkit.js` shares skill groups between Home and About. The live and portable versions consume the same data bindings.

`features/arrival.js` resolves known destinations and delivers a temporary label and pose. The guide updates its prompt only if a conversation has not started. A single page abort signal releases the journey, guide and intersection effects. Browser scrolling remains native. The document progress mark, projector depth and timeline use CSS scroll timelines when available. The page stays readable without WebGL or scroll timelines.

The Chronomonitor draws a connected SVG segment per actual record with progressive enhancement via CSS view timelines. Unsupported browsers see complete paths. Home uses native overflow and snap points for its short guestbook rail. The dedicated route filters all loaded notes locally and indicates the result count. Both open a native note dialog. An observer schedules advances only when the rail is visible. The thumbnail service resolves short-lived local identifiers against current public entries and never requests client-supplied URLs.

`features/metadata.js` owns the route descriptions, canonical URLs and JSON-LD. The loopback document supplies a basic head before scripts run. After successful reads, the router enriches it with visible identity, work, publication and FAQ records. Do not serialize guestbook content, form fields, arbitrary queries or signed URLs. Every preview remains noindex. Production SSR must supply its own full initial head and crawlable content after approval.

The [PDF reader](../prototype/archive/pages/cv.js) requests one validated raster page and its accessible text at a time from the existing Admin renderer. The optional original file uses a separate response. Only the local preview server can resolve its signed URL. No résumé goes into the portable document.

`tools/capture.mjs` is an explicit point-in-time refresh. It checks every detail slug and stops on unreviewed images. The review HTML built by `tools/pack.mjs` has no network-backed content. Rebuild and recheck its digest after any data or code change. [Runbook](../prototype/archive/README.md).
