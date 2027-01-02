# Public portfolio

The Astro site behind [naufalrf.net](https://naufalrf.net). Pages are rendered on the server. Content, guestbook sign-in and posting, messages, bookings, analytics and the AI assistant all go through the Admin API. This app has no database access.

## Local development

It runs inside the monorepo or as its own repository:

```sh
bun install --frozen-lockfile
cp .env.example .env
bun run dev
```

The site opens at `http://localhost:3000` and expects Admin at `http://localhost:3001`. Without Admin, set `PUBLIC_MOCK_DATA=true` to read sample content. That setting disables every write.

Shared `@naufalrf/*` packages are snapshots under `packages/`. Their source commit is in [UPSTREAM-SNAPSHOT.md](packages/UPSTREAM-SNAPSHOT.md).

## Checks

```sh
bun run check       # types
bun run test        # unit tests
bun run acceptance  # real Cloudflare build, stub Admin, real Chrome
bun run gate        # all three
```

The acceptance tests need Chrome or Chromium and the Playwright package from the parent repository. `GATE_JOBS` sets how many run at once (default 4, about 600 MB each).

`bun run build` makes the Node build for the VPS fallback. Cloudflare Pages sets `CF_PAGES=1` and gets the Cloudflare build.

## Documents

- [AGENTS.md](AGENTS.md): rules for anyone changing this repository
- [DEPLOYMENT.md](DEPLOYMENT.md): Pages settings, variables and release checks
- [DESIGN.md](DESIGN.md): the visual design that ships
- [Architecture](docs/ARCHITECTURE.md), [implementation](docs/ASTRO_IMPLEMENTATION.md), [API contracts](docs/API_CONTRACTS.md), [quality gates](docs/QUALITY_GATES.md)
