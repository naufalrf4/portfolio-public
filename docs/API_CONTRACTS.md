# Data and action contracts

The public site talks only to the Admin public API at `ADMIN_API_URL/api/v1/public/`. Types come from `packages/contracts`. The code is the authority: `src/lib/api.ts` for reads and the route files in `src/pages/api` for actions.

## Reads

Every read expects `{ success: true, data }`. `src/lib/payload.ts` checks `data` before a page sees it.

| Admin path | Used by | Notes |
|---|---|---|
| `about` | Every page | Profile, skills, history and links. Time limit 5 s on About, 2 s on Home, 1.5 s for the header and footer. |
| `projects` | Work, feeds | All published projects. |
| `projects?featured=true&limit=3` | Home | Keep Admin's order. |
| `projects/{slug}` | Project page | 404 shows the missing-record page. |
| `blogs?limit=50` | Publications, feeds | Admin returns six without a limit and never more than 50. A log warning appears when 50 are returned. Detail pages use the blog `id`. |
| `achievements` | Home, About | Sorted by the owner's order, then newest first. `monthYear` is free text. |
| `guestbook` | Home, Guestbook | Visible notes. Home shows up to nine. |

Rules:

- A failed read, an empty list and a missing record have different messages. Never replace a failure with sample content.
- Dates may be free text. Show them as written when they cannot be parsed.
- Image addresses known to `src/content/images.json` are served from this site. Other addresses must start with `https://assets.naufalrf.net/`, otherwise the page shows its fallback.
- Generic `website` links in the profile are not shown as contact channels.

Pages also answer as Markdown when a client prefers `text/markdown`, as RSS at `/rss.xml` and as a sitemap at `/sitemap.xml`. An incomplete answer is sent with `no-store`. A failed Markdown read, and a feed with nothing to list, return 503.

## Actions

Middleware refuses any write that is not a same-origin `POST` to `/api/`, except the sign-in callback. Admin paths below use the same public prefix, except the sign-in page.

| Browser request | Admin destination | Contract |
|---|---|---|
| `POST /api/contact` | `contact` | Requires name, email, subject and a message of 20 to 5,000 characters after trimming, plus a fresh `turnstileToken`. Returns `{ id }`. A receipt does not prove that an email was delivered. |
| `GET /api/bookings/available` | `bookings/available` | Accepts only `days` from 1 to 90, default 14. The page requests 21. Other values return 400. Upstream failures and malformed calendars return 503. |
| `POST /api/bookings` | `bookings` | Requires `slotId`, name, email and `turnstileToken`. Phone, notes and timezone are optional. Returns `id`, `status`, `date`, `time` and `duration`. The slot is taken at once, but the request stays `PENDING` until Naufal confirms it. 409 means the time was taken or has passed. |
| `GET /api/guestbook` | `guestbook` | Visible entries. Any upstream failure returns 503. |
| `POST /api/guestbook` | `guestbook` | `message` of 1 to 500 characters, `turnstileToken` and optional timezone. The server adds the guest token from the cookie. Admin publishes the note at once (`visible: true`); the owner can hide or delete it later. 401 clears the cookie. 503 `POST_UNCONFIRMED` means the note may exist, so never repeat it automatically. |
| `GET /api/auth/guestbook-start` | `ADMIN_PUBLIC_URL/public-auth/signin` | 303 with `callbackUrl=/api/v1/public/auth/portfolio` plus `state` and an S256 PKCE challenge. State and verifier stay in a ten-minute `__Host-` cookie. Every refusal is a 303 to `/auth/error`. |
| `POST /api/auth/guestbook-callback` | `auth/portfolio` | Exchanges the one-time code for a guest token, kept for at most one hour in the HttpOnly `__Host-nau-public-guest` cookie. 303 to `/guestbook#compose` or `/auth/error`. |
| `GET /api/auth/guestbook-session` | `auth/sync` | `data` is the visitor, or `null` when signed out. 429 and 503 mean the check failed, not that the visitor is signed out. Admin allows ten checks per IP hash per five minutes. |
| `POST /api/auth/guestbook-logout` | none | Clears both cookies. Only a 200 with `success: true` counts as signed out. |
| `GET /api/cv` | `about`, then the signed file URL | The PDF, checked for host, path, size and signature. `?download=1` sends it as an attachment. Errors are JSON with 404, 429 or 503, except when a visitor opens the address directly: that returns 303 to `/cv`, which explains the problem. |
| `POST /api/rag/chat` | `rag/chat` | `message` and optional `sessionId`. See [Assistant](#assistant). |
| `POST /api/rag/chat/confirm` | `rag/chat/confirm` | `sessionId`, `actionId` and boolean `confirm`. See [Assistant](#assistant). |
| `POST /api/analytics` | `analytics` | `page`, `eventType`, `entityType`, `entityId`, `userSession` and `timezone`. See [Analytics](#analytics). |

## Status codes

- Admin 4xx answers keep their status. The body is replaced with a short error code from this site.
- Every upstream 5xx, timeout, dropped connection, redirect and unreadable answer becomes **503**. Cloudflare replaces the bodies of 502 and 504, so the error code would be lost.
- Content pages answer 503 with `Retry-After: 30` when their main data is missing. An unexpected error shows the 500 page without details.
- Never repeat a write automatically. A lost answer to a booking or note means the result is unknown, and the page says so.

Server requests go through `fetchUpstream` in `src/services/server/upstream.ts`, because Cloudflare Workers reject `redirect: 'error'`.

## Limits

| Route | Limit here | Time limit |
|---|---|---|
| `rag/chat` | 12 per minute, 16 KiB body, 2,000 characters per message | 60 s |
| `rag/chat/confirm` | 6 per minute, 16 KiB body | 30 s |
| `cv` | 12 per minute, file up to 25 MiB | 15 s |
| `contact`, `bookings` | 40 KiB body | 20 s |
| `bookings/available` | none | 8 s |
| `guestbook`, sign-in | 8 KiB body for a note | 10 s |
| `analytics` | 2 KiB body | 4 s |

The per-minute counters live in memory, so each Cloudflare isolate or Node process has its own. They are a soft limit. Admin enforces the real limits: five guestbook posts and three messages or bookings per visitor in five minutes. Throttled requests return 429. The chat and CV routes add `Retry-After`.

The visitor's address comes from Cloudflare there, and on Node from the last `X-Forwarded-For` hop, which our reverse proxy writes. Never expose the Node port directly.

## Assistant

Admin passes on the AI service's answer without a `success` envelope, and this site does the same.

| Field of the chat reply | Meaning |
|---|---|
| `sessionId` | UUID. Sent back with the next question. |
| `message` | The answer. The page renders bold text, links and line breaks only. |
| `citations` | Sources with `title` or `routeLabel`, and `route`. |
| `suggestedActions` | Only entries with `type: "open_page"`, `label` and `target` are used. |
| `pendingAction` | `actionId`, `tool`, `description`, `missingFields` and `slotOptions`. Tools are `create_booking`, `send_message` and `submit_guestbook`. |
| `sources`, `metadata` | Not shown. |

A reply without a valid `sessionId` and `message` counts as a failure. At most five links are shown, and only to known pages on this site or ordinary web addresses. The confirm reply is `{ success, message }`.

Errors use `{ success: false, error: { code, message } }` with `INVALID_CONTENT_TYPE`, `INVALID_BODY`, `REQUEST_TOO_LARGE`, `RATE_LIMITED`, `REJECTED`, `CHAT_TIMEOUT` or `CHAT_UNAVAILABLE`.

- The input accepts 500 characters. One question is sent at a time. Closing the dialog or leaving the page cancels it and keeps the text as a draft.
- When the AI fails, the page says so and shows a prewritten reply labelled as fixed, with a retry.
- Nothing is sent to Naufal until the visitor presses Confirm. If the result of a confirmation is unknown, the page says it may have gone through.
- The conversation stays in memory and is gone after a reload.

## Guestbook sign-in

1. The form opens `/api/auth/guestbook-start`, which stores a state and a PKCE verifier in a ten-minute HttpOnly cookie and redirects to Google sign-in on Admin.
2. Admin returns a one-time code by form `POST` to `/api/auth/guestbook-callback`.
3. The server exchanges the code and keeps the guest token in an HttpOnly cookie for at most one hour. No identity or token appears in a URL or in script-readable storage.
4. A posted note is public at once. The owner can hide or delete it in Admin.

Sign-in works only when the address in the browser equals `SITE_URL`, a Turnstile key is set, and the site is either production or a local pair of Public and Admin.

## Forms

- Each submission needs a new Turnstile token for its own action: `contact`, `booking` or `guestbook`. Admin checks the action and the hostname.
- Drafts stay in `sessionStorage` (`nau:draft:*`) until they are sent or the visitor signs out of the guestbook. Turnstile tokens are never stored.
- A booking is recorded in `nau:booking:unconfirmed` before it is sent and removed once the outcome is known. While it remains, the page warns that the request may already have been received before it offers other times.
- Times are in Jakarta time. A slot lasts 15 to 120 minutes and may cross midnight. The visitor's own timezone is sent separately.
- An empty calendar and a failed calendar read are different. Never invent times.
- Admin stores where a request came from. Keep the labels `/#guestbook`, `/contact`, `/contact#booking` and `/chat` as they are.

## Analytics

The browser sends page views, known clicks and completed actions to `/api/analytics`. It sends nothing when the hostname in the address bar differs from the host of `SITE_URL`, in mock mode, or when the visitor uses Do Not Track or Global Privacy Control. Local copies, Previews and tests therefore add nothing to the real figures.

`src/features/telemetry/policy.ts` holds the closed list of pages, links and controls. The browser and the server both apply it, so free text, titles, queries and full URLs never leave the page. The session ID is random and lives until the page is reloaded.

## Server logs

When `ADMIN_INTERNAL_API_TOKEN` is set, server log entries go to Admin at `/api/v1/internal/logs`. Never log request bodies, names, email addresses or tokens.
