# Architecture

The public site is an Astro 5 server application. It renders pages from the Admin public API and proxies visitor actions back to it.

```
browser -> Cloudflare Pages (workerd) -> Admin public API -> database, storage, AI service
```

It has no database access and never calls the RAG service directly. Production runs on Cloudflare Pages. A Node build of the same source is the fallback for the VPS.

## Source layout

| Path | Responsibility |
|---|---|
| `src/pages` | Routes. A page loads its data, sets metadata and hands both to a feature view. |
| `src/pages/api` | Same-origin routes for the browser: contact, bookings, guestbook, sign-in, chat, CV and analytics. |
| `src/middleware.ts` | Origin check for writes, security headers, redirects for old addresses and Markdown for clients that ask for it. |
| `src/layouts` | `BaseLayout.astro` owns the document head, shell, route cover and reveal effects. |
| `src/features` | One folder per area: view, client script, server proxy and tests together. |
| `src/components` | Shared pieces without their own data access. |
| `src/lib` | Admin read client, payload checks, SEO, dates, forms and preferences. |
| `src/services/server` | Server-only configuration, bounded body reader and `fetchUpstream`. |
| `src/services/guestbook` | Server side of guestbook sign-in and posting. |
| `src/content` | Service copy and the map from known CMS images to local files. |
| `src/styles` | One CSS file per concern, in the order imported by `BaseLayout.astro`. |
| `packages` | Snapshots of the shared contracts, HTTP helpers and TypeScript config. |
| `tests/acceptance` | The release gate. See [quality gates](QUALITY_GATES.md). |

## Reading content

- `src/lib/api.ts` reads Admin with a five-second limit. Data a page can do without gets two seconds, and the shared profile 1.5 seconds.
- `src/lib/payload.ts` checks each answer. Bad rows are dropped. A payload that cannot be used counts as a failure.
- A page asks for the profile once per request. The layout falls back to a built-in profile so contact links survive an outage.
- Home renders if at least one feed answers and marks the sections that failed. About, Work and Publications answer 503 when their main data is missing.
- Partial pages are sent with `Cache-Control: no-store`.

## Writing

The browser posts JSON to `/api/`. Middleware accepts only `POST` from the same origin, with one exception for the sign-in callback from Admin. Each route limits and validates the body, sends a fixed set of fields to Admin and returns a small answer. Upstream failures become 503. The [API contracts](API_CONTRACTS.md) list every route.

A copy opened on `localhost` can only write to an Admin on the same machine. Mock mode disables all writes.

## State in the browser

| Where | What |
|---|---|
| Memory | The assistant conversation, for one visit |
| `sessionStorage` | Form drafts (`nau:draft:*`) and a booking whose result is unknown (`nau:booking:unconfirmed`) |
| `localStorage` | The sound preference (`archive:sound`) |
| HttpOnly cookies | Guestbook sign-in |

No token is ever written to storage that scripts can read.

## Two runtimes

Cloudflare and Node differ in ways that have caused outages. Server-side `fetch` must go through `fetchUpstream`, because workerd rejects `redirect: 'error'`. The Node adapter needs `security.allowedDomains` in `astro.config.mjs`, or it reports every request as `localhost` and the origin check refuses all writes. Visitor addresses come from Cloudflare there, and from the last `X-Forwarded-For` hop on Node, so the Node port must stay behind the reverse proxy.
