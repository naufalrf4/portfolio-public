# Quality gates

A change is ready when `bun run gate` passes on the exact commit and a person has checked what the gate cannot see. The gate never decides a deployment. The owner does.

## The gate

| Step | Command | What it runs |
|---|---|---|
| Types | `bun run check` | `astro check` on every component and script |
| Unit tests | `bun run test` | Tests next to the code in `src/` |
| Acceptance | `bun run acceptance` | `tests/acceptance/all.sh`: the Cloudflare build in workerd, a stub Admin with synthetic data and real Chrome |

`GATE_JOBS=2 bun run gate` limits parallel work on a small machine. To run one spec, use `GATE_PORT=4410 node tests/acceptance/run.mjs forms`. Add `--no-build` to reuse the last build. Logs are in `.acceptance/`.

Nothing in the gate reaches production. Cloudflare Turnstile is replaced by a fake script.

## What the acceptance tests prove

| Spec | Covers |
|---|---|
| `core` | Every main page reveals its sections without script errors. Server routes reach Admin from workerd. N.A.U. opens before and after in-site navigation. |
| `home` | Real, empty and failed feeds on Home, free-text dates, toolkit and journey tabs, publication links, escaped CMS content, structured data, icons and cache headers. |
| `loading` | One failed or slow feed never takes down a page. Unusable rows are dropped. The 500 and 503 pages work without Admin or scripts. Feeds and Markdown never present a failure as content. |
| `forms` | Message, booking, guestbook and CV: success, refusal, lost replies, drafts, expired sign-in, Turnstile timeouts, and 503 with a code for upstream failures. |
| `shell` | Assistant answers, limits, confirmation and fallbacks, route cover, menu, sound, no-JavaScript reading, and analytics privacy. |

## What still needs a person

- Google sign-in, Turnstile, the AI service and the CV file against the live systems
- Delivery of email and the owner's calendar after a booking
- Real phones, screen readers, 200% zoom and Safari or Firefox
- Visual review at 1280 and 390 pixels after a style change
- Field performance against the [budget](PERFORMANCE_BUDGET.md)
- Pages variables and secrets, and the Node image on the VPS fallback

## Adding a test

Write the test so it fails without the fix. Unit tests sit next to the code. Browser behaviour goes in the matching spec in `tests/acceptance/specs/`. Export `parallel = true` only from a spec that never calls `admin.set()`.

## Historical evidence

These files record the site before the rebuild of December 2026 and are not part of the gate. `docs/evidence/p0.test.ts` expects the old pages and partly fails on purpose. `docs/evidence/privacy-probe.mjs` reproduced the old sign-in leak. [desktop.png](evidence/desktop.png) and [mobile.png](evidence/mobile.png) show the old home page. [P0 verification](P0_VERIFICATION.md) explains them.
