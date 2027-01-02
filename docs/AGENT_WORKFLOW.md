# Archive review ownership

> **Historical record.** How the prototype work was divided. [AGENTS.md](../AGENTS.md) holds the current rules. Links to `archive-evidence/` and `prototype/archive/` open only on the owner’s machine, because those folders are not in Git.

The [phase tracker](MASTER_IMPLEMENTATION_PLAN.md) records decisions. The [gate report](AR08_REVIEW.md) names the candidate, evidence, open risks and rollback. One lead owns shared files, applies findings and verifies the integrated result. Give each worker specific files, acceptance checks and a handoff boundary. Use the deployed revision for parity and preserve unrelated changes and the separate game.

## AR-08 work split

One contributor owned the initial quick profile. A second owned the continuous guestbook, its styles and isolated tests. After both handoffs the integration owner expanded the résumé to three jobs, one education record and three awards. The same owner handled the shared toolkit, arrival cues, navigation, portrait and motion, then checked the result in a browser.

After approval, assign one writer to the shared Astro shell and public tokens. Give the feature owners separate routing, data, visual and validation responsibilities. Keep API operations in services, transformations in content adapters, reusable controls in components and feature state beside its consumer. Introduce an island only for a concrete interaction boundary. Require brief code review and behavioral evidence for each change. Keep comments for decisions the code cannot express.

## AR-07 work split

Three owners handled separate files. Publications owned the editorial layouts and five illustrated covers. Work owned its project gallery, search and responsive image layout. About owned its journey, recognition and collaboration panels. The lead owned shared navigation, the guide, identity, Guestbook, communication, discovery metadata, integration tests and evidence. The local browser pass checked the combined result. All writes stayed out of the deployed applications.

## AR-06 work split

Three independent contributors owned the Chronomonitor, CV reader and Guestbook with destination validation. Each worked in its own module, associated styles and focused tests. The integration owner controlled shared page composition, navigation, role and portrait lifecycle, reversible pass, quick profile, visual review, evidence and documentation. All work stayed inside the existing review scope. The previous [AR-05 baseline](P1_ARCHIVE_REVIEW.md) remains available for comparison.

## AR-05 work split

| Owner | Work and handoff |
|---|---|
| Implementation lead | Public page compositions, routing, UI, identity optics, assistant integration, content adapter, local review host, packing, visual revisions and integrated browser QA. |
| Communication and content worker | Two-channel station, forms, booking state and schedule handling, station styles and synthetic race tests. Updated sitemap, navigation and compatibility rules. |
| Contract and privacy worker | Public read allowlist, field projections, PDF streaming, request limits and offline failure cases. Supplied endpoint and public read evidence without retaining raw visitor records. |
| Illustration worker | Original atrium, library, equipment wall and teletype drawings, editable atlas and asset records. |
| Independent test path | The previously developed [isolated verifier](../prototype/archive/tests/independent/check.mjs) compares the standalone file with a fresh export and exercises it in a separate frame. The lead ran it on the integrated candidate. |

Reuse the [visual research](archive-evidence/p0/references.md), [content audit](archive-evidence/p0/content.md), [deployed security findings](P0_VERIFICATION.md) and [character rig](../prototype/archive/assets/guide/proof/README.md). Record changed presentation rules in [change control](CHANGE_CONTROL.md). Keep test-only calendars and identities outside the normal entry point. Never include private URLs, environment values or raw API exports in delegated prompts, recordings or evidence.

## Handoff

After visual review, record the owner's decision against the supplied digest. Only then can the authorized local Admin and Public privacy work begin. Retest authentication, telemetry, call scheduling and form submission in a controlled environment before any release. The production writer must reconcile the deployed baseline first. A release decision is separate. The office-only QA tool is excluded from this personal project.
