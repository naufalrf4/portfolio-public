# AR-07 · Archive review

> **Historical record.** The AR-07 review of the design prototype. [DESIGN.md](../DESIGN.md) describes the design that shipped. Links to `archive-evidence/` and `prototype/archive/` open only on the owner’s machine, because those folders are not in Git.

**30 December 2026 · P1.1. Ready for owner review. Visual freeze remains open.** This revision applies to the [main portfolio study](../prototype/archive/README.md). The [previous review](AR06_REVIEW.md), production Astro application, Admin and the independent 3D app remain in place.

## Review the result

1. Start the [connected preview](../prototype/archive/README.md). Let two roles pass without moving the pointer. Hover or tap the portrait to compare the original photo. Open the 30-second profile and close it with Escape.
2. Browse the publication shelf. Open a volume, then compare it with the previous issue covers. Move along the visitor rail, read a long note and search the full Guestbook.
3. In Work, try the flagship controls and IoT filter. Open a case study, enlarge a screenshot and return with Back. In About, turn the personnel card, switch My journey categories, compare award photos and select a collaboration topic.
4. Start a draft on Contact. Switch channels and return. The preview never transmits the draft or creates an appointment. Open More to reach the other destinations.

The [offline edition](archive-evidence/ar07/nauatdev.html) is a self-contained snapshot with 110 bundled assets. Its SHA-256 is `0af9f27194734e382cfe9912534d50d4d5825819f9f5ac43a339beafacc089ae`. It contains four reviewed anonymous guestbook excerpts. For the current calendar, public visitor images and the real CV use the connected mode. No identity handoff, database access, model invocation or external form submission occurs in either preview.

The owner's local `portfolio-archive-ar07` media folder includes an index, 22 sheets of four captures each, the combined PDF and ten silent MP4 recordings. Keep that folder outside version control because the captures show real visitor messages and the CV. The repository contains [capture metadata](archive-evidence/ar07/screens.json) and [video details](archive-evidence/ar07/recordings.json) only.

## Changes and source ownership

| Area | Result |
| --- | --- |
| First visit and identity | An amber index turns while the catalogue loads. There is no minimum wait. [Identity](../prototype/archive/features/identity.js) protects the bright areas on the mouth and shirt before applying the projection. The pass and hero share the same owner-supplied WebP. Automatic scans use the next genuine role after 3.65 seconds. Hover keeps rotation active. Keyboard focus, dialogs, reduced motion, invisibility and route exit suspend it. |
| Navigation | [More](../prototype/archive/features/navigation.js) includes Publications, Guestbook, Ask N.A.U., Anonymous Message, Link in Bio and Explore 3D Portfolio. CV access stays in the quick profile and About. No guide visibility preference, music interface or Play destination remains. |
| Books | The [journal](../prototype/archive/pages/journal.js) uses publisher images when present and five hand-drawn subjects tied to exact public IDs. The home shelf leads to the editorial index, summary and original source. A missing cover never creates a fictitious publication. |
| Visitors | [The ledger](../prototype/archive/pages/guestbook.js) displays up to nine signed slips with a postmark, date and a photo or initials. Pause, touch and keyboard controls share a full-message dialog. The full Guestbook searches the loaded messages and pages six at a time. Deep green connects the preview, invitation and footer. |
| Projects | The [Work gallery](../prototype/archive/pages/work.js) separates the flagship reel from searchable screenshots, keeps actual project classifications and restores the selected feature, query, batch and scroll. Genuine project records remain even if a project website duplicates a suppressed profile link. |
| About | [My journey](../prototype/archive/features/chrono.js) retunes the instrument by category. The [profile](../prototype/archive/pages/profile.js) has a chronological photo selector and a collaboration file with Products, Automation and Teaching. Use arrows, Home or End to change selections. |
| Contact | [The station](../prototype/archive/pages/station.js) combines the message and booking channels, a teletype and telephone, wired contact links and a question file. It has no guestbook preview. Only validated GitHub, LinkedIn, Instagram and email entries enter the [connection surface](../prototype/archive/features/connections.js). Website records stay out of contact links. |
| Guide | The [pixel study](archive-evidence/ar07/guide.html) uses the owner's fourth device reference showing Miss Minutes. A stepped dial, jointed arms, gaze, blink and expression changes demonstrate eleven states. This is a local reference adaptation. The drawing differs in detail and publication rights remain unverified. No film screenshot, logo, clip or audio is embedded. The guide stays named N.A.U. and answers from public records in memory. Its conversation closes with Minimize or Escape. |
| Discovery | [The metadata builder](../prototype/archive/features/metadata.js) provides canonical URLs, descriptions, Open Graph and JSON-LD. The first response uses the resolved route. Connected navigation adds the available public profile, roles, collections, creative works, articles and eight visible FAQ pairs. It never assigns authorship to a press mention. Errors and auth pages have no public graph. Query strings, guest messages and form data stay out of the graph. Preview pages remain noindex. Production SSR, indexing and search or answer visibility have not been established. |

See [design](DESIGN_DIRECTION.md), [illustrations](archive-evidence/ar07/illustrations.html), [assets](ASSET_REGISTRY.md), [motion](MOTION_REGISTRY.md), [navigation](NAVIGATION.md), [routes](SITEMAP.md), [component ownership](COMPONENT_REGISTRY.md), [architecture](ARCHITECTURE.md) and the [changed-file inventory](archive-evidence/ar07/files.json).

## Content and compatibility

The [public read sample](archive-evidence/ar07/public-reads.json) used the [existing allowlisted Admin adapters](API_CONTRACTS.md). No credentials were sent. Counts describe the reviewed feed and may change.

- Seven roles, 46 skills and 14 displayed history entries after the existing owner exclusion. Four employment entries, two education records, five organizational records and three certifications.
- Twenty-five projects in three actual categories with 62 images. Home uses the three selected slugs from the limited feed. Work shows all seven featured records. The three website-type profile entries do not supply social links.
- Five public writing records, six achievements and ten award photographs. Twenty-seven public entries had 25 unique available thumbnail handles. The connected viewer read the two actual CV pages.
- The 21-day availability map was empty. Book a Call accurately offered a message or a retry. Local calendar fixtures exercised the additional selection, review and pending states. No real appointment was created.

## Verification

| Gate | Evidence |
| --- | --- |
| Functional | [Checks](archive-evidence/ar07/checks.txt) cover 34 Node tests, 14 Bun route, schedule and bundle tests, seven baseline cases and 359 loopback assertions. Forty write-method checks returned 405. [Desktop and mobile journeys](archive-evidence/ar07/journeys.json) include 39 AR-07 checks per size, keyboard selection, drafts, photo fallback, PDFs, booking, history and quiet mode. [Separate HTTP fixtures](archive-evidence/ar07/boundaries.json) verified loading, delayed failure, retry, empty feeds, a missing role array and a single real role. |
| Visual and motion | [88 screenshots](archive-evidence/ar07/screens.json) at 1440 × 900, 1280 × 800, 768 × 1024, 390 × 844, 360 × 800 and 844 × 390. The initial document was held before module execution to photograph the opener. [Ten recordings](archive-evidence/ar07/recordings.json) retain the browser dimensions and total 125.7 seconds. All were decoded and frame-sampled. These motion samples precede the final four-pixel edge adjustment. [Timer observations](archive-evidence/ar07/dialogTimers.json) show both role and visitor movement pause under the conversation and resume on close. |
| Architecture | [Contract matrix](COMPATIBILITY_MATRIX.md) and [local workflow](AGENT_WORKFLOW.md). The review uses the existing frontend and public read boundaries. No production source, dependency, lock, deployment or submodule pin changed. The guide and journal need no WebGL. |
| Accessibility | [588 route and viewport combinations](archive-evidence/ar07/layout.json) across 14 sizes passed the layout checks. [150 axe reports](archive-evidence/ar07/accessibility.json) at five sizes returned zero automated violations. [After the edge correction](archive-evidence/ar07/edge-checks.json), 168 layout cases and 18 primary page audits passed again. Manual review flags concerned contrast and ARIA relationships. [190 ID references](archive-evidence/ar07/aria.json) resolved once each in 18 views. [Contrast samples](archive-evidence/ar07/contrast.json) cover 72 pairs and 754 measured runs. A four-pixel shadow crossed a service heading while scrolling at 360 pixels. Both bars now draw the edge inside. The repeated sample at that position measured 13.82 to 1. Sampling skips obscured or unmatched text and cannot certify every pixel. |
| Performance and regression | See the [measurement protocol](PERFORMANCE_BUDGET.md) and [raw local runs](archive-evidence/ar07/performance.json). [The exact offline bundle](archive-evidence/ar07/portable.json) passed 132 checks at each of two sizes with no subrequests. The cover atlas contains 20 drawings. The revised JavaScript and styles passed the scoped format check. |

## Remaining decisions

Keep P1.1 open for owner review. The clock study requires a publication decision or an original replacement. The installed Public checkout has no local Astro executable. The production build is unverified and no dependencies were installed. Real touch hardware, OS-level motion preferences, screen readers, field INP and Cloudflare measurements remain open. Preserve the deployed revision before any migration.

The existing Public login callback and telemetry finding in [P0](P0_VERIFICATION.md) still blocks release. The owner authorized a local Admin and Public repair only after visual approval. Keep the production service unchanged until the separate release decision. To compare or roll back the design, use the [AR-06 portable reference](archive-evidence/ar06/nauatdev.html). No production rollback is necessary.
