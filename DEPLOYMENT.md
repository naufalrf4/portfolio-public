# Deployment

Cloudflare Pages builds this repository from GitHub and serves `naufalrf.net`. **A push to `main` deploys production.** Other branches can get a Preview deployment.

## Build settings

- Build command: `bun install --frozen-lockfile && bun run build`
- Output directory: `dist`
- Pages project: `naufalrf-public`, configured in `wrangler.toml`
- Bun: `1.4.3`, pinned in `wrangler.toml`, `package.json` and `Dockerfile`

Pages sets `CF_PAGES=1`, which selects the Cloudflare adapter. Any other build uses the Node standalone adapter. The `Dockerfile` makes that Node build for the parent repository's VPS fallback service. `SITE_URL` must also be set while building for Node, because it defines the host the server accepts. Without a match, every form post is refused with 403.

## Variables

`wrangler.toml` holds the public values for Production and Preview. Pages does not inherit them between environments, so both blocks list them in full. Set the token as a secret and the Turnstile key as a variable in Pages, and commit neither.

| Variable | Kind | Purpose |
|---|---|---|
| `ADMIN_API_URL` | variable | Admin origin for server-side reads, writes and the AI assistant. |
| `ADMIN_PUBLIC_URL` | variable | Admin address the visitor's browser opens for Google sign-in. |
| `SITE_URL` | variable, build and runtime | Canonical URLs, sitemap, sign-in checks and the only host that sends analytics. |
| `PUBLIC_SITE_URL` | variable | Read only when `SITE_URL` is missing. |
| `PUBLIC_MOCK_DATA` | variable | `false` in production. `true` shows sample content and disables writes. |
| `PUBLIC_TURNSTILE_SITE_KEY` | public key, set in Pages | Turnstile widget for the forms. Without it, guestbook sign-in and every form stay disabled. |
| `ADMIN_INTERNAL_API_TOKEN` | secret, set in Pages | Sends server logs to Admin. Optional. Never use a `PUBLIC_` prefix. |

Never configure database credentials, `RAG_SERVICE_URL` or RAG credentials here. Local Wrangler secrets belong in `.dev.vars`, which Git ignores.

The Cloudflare adapter names a `SESSION` KV binding by default. This app does not use `Astro.session`, so no binding is needed. If that changes, declare it in `wrangler.toml` first.

## Before a release

1. `bun run gate` passes on the exact commit.
2. The owner approves the deployment.
3. Any Admin change this release depends on is already live.

A Preview address shows real public content. It cannot complete guestbook sign-in, because that requires `https://naufalrf.net`, and it sends no analytics. Messages and bookings sent from a Preview reach the live Admin when Turnstile accepts that hostname, so do not test them there.

## After a release

Check by hand what the gate cannot: one page of each kind, one AI answer, Google sign-in up to the guestbook, the Turnstile check on the forms and the CV. Send a real message, booking or note only when the owner agrees.

To roll back, promote the previous deployment in Cloudflare Pages, then revert the commit so the next push does not bring the fault back.
