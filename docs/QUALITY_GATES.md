# Quality gates

Use the [phase plan](MASTER_IMPLEMENTATION_PLAN.md), [deployed baseline](P0_VERIFICATION.md), [acceptance budgets](PERFORMANCE_BUDGET.md) and [change requests](CHANGE_CONTROL.md). Grade the actual artifact and record its digest. Every phase needs a decision on all five gates. Keep untested conditions open and block freeze when a major or critical defect remains.

## AR-08 review

The [current report](AR08_REVIEW.md) links the actual views, recordings, results and review limitations. Follow the [test procedure](../prototype/archive/README.md).

1. **Functionality.** Visit every route with the published catalogue and check aliases, missing records and failed reads separately. Exercise the portfolio with the keyboard. Verify hero toggle, single and many roles, quick profile, reversible pass, PDF pages, visitor rail, archive history, timeline, awards, conversations, delivery previews, channel switching, date expiry and stale-read cancellation. The demo may never send a message, sign in to an account or cause a reservation.
2. **Visual quality and motion.** Compare the actual owner photograph with its unfiltered layer, inspect small and large compositions, check readable contrast on the backgrounds and see the transitions in motion. Verify seven Home sections, two navigation orders, real media, no unsupported portfolio items and a single guide with a dismissible conversation. Check the non-black portrait highlights, cover treatments and the single color sequence across ledger, call to action and footer. Record publication rights separately. Keep the design open until the owner reviews the evidence.
3. **Architecture.** Inspect the [interfaces](COMPONENT_REGISTRY.md), [read-only boundary](API_CONTRACTS.md), [asset sources](ASSET_REGISTRY.md), [motion cleanup](MOTION_REGISTRY.md) and actual change paths. Reject exposed credentials, snapshots with personal contact data from visitors or signed media, cross-app source edits and unwanted dependency changes. The old guestbook callback remains a production blocker.
4. **Performance and accessibility.** Cover 1440 × 900, 1280 × 800, 768 × 1024, 390 × 844 and 360 × 800. Include landscape, reduced motion, 44 × 44 CSS px targets, keyboard focus, no overflow and no covered controls. Review contrast at 4.5 to 1 for regular text and 3 to 1 for large text. Check screen readers, 200% zoom, safe areas and real touch hardware before release. Automated results cannot certify these. Apply the [measurement protocol](PERFORMANCE_BUDGET.md) to both production targets.
5. **Documentation and regression.** Attach evidence for the exact candidate. Record content counts, external verification limits, rollback and the next approval. Rerun affected cases after every change. A labelled visual example proves only the local interaction.

## Later gates

Security remediation in Public and Admin can start locally after explicit design approval. Require synthetic credential tests on both adapters, safe callback handling, scrubbed telemetry, server log checks and no personal data in URLs. Reconcile the deployed revision before production edits. Preserve the [matrix](COMPATIBILITY_MATRIX.md) across production forms, real Turnstile, RAG, identity, content negotiation, SEO, shared presence and deployment. Confirm the release target separately.

## Archived P0 baseline · 2026-12-28

`docs/evidence/p0.test.ts` is retained as historical evidence for the pre-rebuild Public baseline. It intentionally expects the old 12-page, 8-proxy inventory and the legacy 302 guestbook redirect. Do not use it as the release gate for `rebuild/astro-from-scratch`.

## Current rebuild gate

From `apps/public-astro`, run `bun run check`, `bun test src`, `bun test docs/evidence/p1-api.test.mjs`, `bun test docs/evidence/p1-edge.test.mjs`, `bun test docs/evidence/p1-social.test.mjs` and `bun run build`. These checks cover the current Astro source, API boundary, edge behavior, social metadata and production build. The current guestbook start contract intentionally returns 303.

Production [desktop 1440×900](evidence/desktop.png) and [mobile 390×844](evidence/mobile.png) show the legacy split hero changing to a stacked portrait and bottom navigation. These are homepage viewport captures, not proof of deployed Git revision or functional parity.

Initial audit had no app node_modules. See [conditional verification](P0_VERIFICATION.md) for isolated builds and privacy findings.
