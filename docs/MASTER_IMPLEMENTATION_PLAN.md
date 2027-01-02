# Public archive delivery plan

> **Historical record.** The rebuild plan of December 2026. The rebuild is live since 31 December 2026, and [architecture](ARCHITECTURE.md) and [quality gates](QUALITY_GATES.md) replace it. “Not released” statements below are out of date. Links to `archive-evidence/` and `prototype/archive/` open only on the owner’s machine, because those folders are not in Git.

The live baseline is [portfolio-public 9abcb74](https://github.com/naufalrf4/portfolio-public/commit/9abcb743f66f526d8b1bbc472c23627f742cf7d0). Preserve its changes before starting a production branch. The parent and Public main still point to eb9e9c6. Directly deploying either would remove work already visible to visitors. [Previous plan](archive-evidence/legacy-ledger/MASTER_IMPLEMENTATION_PLAN.md).

| Phase | Deliverable | Evidence needed to advance |
|---|---|---|
| P0 | Deployed source, API, privacy and content audit | Record both references and adapter results. Track the legacy credential return separately until repaired. |
| P1 | Standalone archive under `prototype/archive` | Revised [sitemap](SITEMAP.md), [navigation](NAVIGATION.md), seven Home sections, real Work records and publications, the two-channel Communication Station, illustration studies, keyboard interactions and real browser evidence. No production writes. |
| P1.1 | [Unfrozen review candidate](AR08_REVIEW.md) | Regression evidence, measurements, limitations, exact digest and explicit owner approval. Approval unlocks local security repair. |
| P0 security follow-up | Scoped Admin and Public handoff repair | Synthetic callback and log canaries clean on both adapters. Turnstile, single use, moderation and the existing 3D origin independently tested. No P2 production work while a critical issue remains. |
| P2 | Production foundation and showcase | Scope new tokens to Public, document interfaces, verify theme contrast and touch targets. |
| P3 | Navigation, assistant shell and document preferences | Keyboard, safe areas, route focus, one welcome, dismissal and preserved conversation. |
| P4 | Production guide, props and fallback | Editable source, pose tests, texture and geometry budgets, GLB parity where the camera needs it, license record. |
| P5 | Scene lifecycle, animation and projection | Hide, resume, interrupt, change routes and lose WebGL without frame leaks. |
| P6 | Archive Reception through Communication Station SSR | Content before hydration, useful work links, CV, partial CMS outage coverage, cold loads. |
| P7 | Editorial and contact destinations | Five navigation controls, canonical Work and Contact documents, both view queries, aliases, typed public content, case studies, media, 404, feeds and negotiated Markdown. |
| P8 | Real Admin and Presence integration | All [compatibility cases](COMPATIBILITY_MATRIX.md) including signed identity, preserved form drafts, two separate Turnstile actions, per-slot duration, calendar conflicts, two clients and confirmations. |
| P9 | Release candidate | Five quality gates, staging and rollback drill, CI and owner release approval before deployment. |

Every row requires a [gate record](QUALITY_GATES.md). Escalate blockers with evidence. A prototype simulation can demonstrate presentation only. It cannot pass production authentication, availability, RAG or submission gates.

## Current decision

AR-08 retains the chosen projection. The complete direction still needs review. The [current report](AR08_REVIEW.md) covers the revised archive, browser checks and open decisions. Compare [AR-07](AR07_REVIEW.md), [AR-06](AR06_REVIEW.md) and [AR-05](P1_ARCHIVE_REVIEW.md). P1.1 requires a decision on the exact candidate. The borrowed character study needs a publication decision before it can enter production.
