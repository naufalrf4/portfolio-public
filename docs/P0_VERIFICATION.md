# P0 · Public archive audit · 30 December 2026

> **Historical record.** The audit of the old site on 30 December 2026. The rebuilt site is live and its checks are in [quality gates](QUALITY_GATES.md). Links to `archive-evidence/` and `prototype/archive/` open only on the owner’s machine, because those folders are not in Git.

## Release provenance

The Public checkout on rebuild/astro-from-scratch, remote main and both parent trees point to eb9e9c6. The latest Cloudflare production deployment observed for naufalrf-public was 4720e436 from [9abcb74 in Public PR 1](https://github.com/naufalrf4/portfolio-public/pull/1). It contains twelve additional commits, including the 30-second profile, selected-work order, mobile chat and client analytics cleanup. A PR was not merged as part of this audit. Use the latter source for comparison, preserve local work, and establish the new branch from the reviewed deployed tree after approval. The older [P0 report](archive-evidence/legacy-ledger/P0_VERIFICATION.md) describes the older pin.

## Evidence and gate status

| Gate | Finding |
|---|---|
| Function | 24 route files including 12 Astro pages, 8 proxy files and 4 discovery handlers. Seven earlier inventory checks pass with 56 assertions at the checkout. The deployed export passes 70 Bun tests with 136 assertions and TypeScript. No OAuth or real posts. |
| Visual | Reviewed 12 live routes at 1440 by 900 and 390 by 844, including the light theme, intro and booking states. Home was 11,233 CSS pixels high at 390. Projects was 11,945 and Services 10,310. The public profile had no avatar and three external publication covers failed on the test network. Keep useful text and local alternatives. [Reference study](archive-evidence/p0/references.md). |
| Architecture | Public uses Admin only. Same-origin Astro proxies, real-time Presence, server routing, reader fallbacks, Jakarta handling and two build targets are mapped in [architecture](ARCHITECTURE.md) and [contracts](API_CONTRACTS.md). |
| Performance and accessibility | Isolated frozen install with Bun 1.4.5. Mock Node and Pages builds completed in 18.09 s and 25.03 s. Both generated 68 client JS files totaling 459,748 bytes at individual gzip level 9, of which GlobalScene contributes 131,553 bytes. These are bundle inventory numbers across routes. Actual per-route transport, responsiveness and new field metrics remain unverified. |
| Evidence | See [test sources](archive-evidence/p0/), [compatibility](COMPATIBILITY_MATRIX.md), [budgets](PERFORMANCE_BUDGET.md) and [change control](CHANGE_CONTROL.md). Runtime privacy is an open release gate. |

## Blocking issue · Public identity

Admin currently accepts an allowlisted destination, then builds a URL containing an email and a signed credential. Public reads the values after hydration, stores the credential in localStorage and replaces the history entry when all fields match. Home hydration is visibility-dependent. A fragment such as /#guestbook cannot keep query data out of the initial document request. Browser cleanup alone is insufficient.

At 9abcb74 the analytics helper cleans URLs and uses no-referrer. The Astro proxy still forwards arbitrary submitted JSON and the shared header adapter forwards a supplied Referer. A server failure or untrusted client cannot rely on browser cleanup. The built contact island includes logger setup but neither adapter's browser assets contained the synthetic internal secret. This audit does not establish a disclosure of real user data.

The [controlled runtime report](archive-evidence/p0/privacy.md) and [two-adapter results](archive-evidence/p0/privacy-results.json) confirm both full callbacks open the composer. A same-origin resource received a synthetic callback Referer before hydration. Missing email or disabled scripts left it visible. Five pageviews and two clicks per adapter were clean through the normal collector, while direct proxy submissions retained both markers. The Node test log batch was clean. Workerd log delivery remains unverified. Both privacy gates failed as expected. No production credentials or identity submissions were used.

### Remediation sequence after owner visual approval

1. Add a separate fixed Public handoff in Admin using the existing one-use mechanism with an independent namespace and audience. Do not send bearer tokens, identity or a redeemable credential in a URL. Bind a form POST to a brief, single-use state and S256 proof. Reject unexpected origin, duplicate parameters, stale state and replay. Require HTTPS, no-store, no-referrer and a strict form destination.
2. Exchange only on the Public server. Keep the signed credential in a host-only Secure HttpOnly cookie. Return only display data. Protect unsafe requests with origin checks, existing submission controls and fresh Turnstile verification. Keep Admin moderation, rate limits and identity authority.
3. Consume legacy callbacks before HTML or JavaScript, discard credentials, remove legacy persisted credentials, and redirect to a clean destination. A clean /#guestbook may open the composer. Never restore identity from a legacy URL.
4. Allowlist event fields at the browser, proxy and Admin. Suppress sensitive URLs and referrers. Separate the log shipper from browser imports. Never record headers, credentials, raw callbacks or form content in logs.
5. Repeat synthetic success, failure, replay, concurrent use, delayed hydration, referrer, telemetry, console, storage and access-log checks on both adapters. Confirm clean pageviews and the 3D handoff independently. Run a controlled staging provider check before release.

The [OAuth security BCP](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.3), [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude) and [session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) inform these controls.

## AR-05 follow-up · 30 December 2026

The [read-only preview verification](archive-evidence/p0/production-read.md) covers backend data selection and PDF handling. The [visual review](P1_ARCHIVE_REVIEW.md) uses a local identity demonstration. It cannot clear the production findings above. Neither live authentication nor telemetry was exercised with visitor credentials.

## Decision

The inventory is sufficient to design isolated screens. The security gate remains open. AR-02 explicitly defers remediation to after visual approval. No identity-bearing production integration, Astro reset, branch switch or deployment is authorized by this report.
