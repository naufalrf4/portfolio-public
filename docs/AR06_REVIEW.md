# AR-06 | Archive design review

> **Historical record.** The AR-06 review of the design prototype. [DESIGN.md](../DESIGN.md) describes the design that shipped. Links to `archive-evidence/` and `prototype/archive/` open only on the owner’s machine, because those folders are not in Git.

**30 December 2026. P1.1 is ready for the owner's visual review. The design remains open.** The [AR-05 baseline](P1_ARCHIVE_REVIEW.md) provided the foundation. The original game at `3d.naufalrf.net` remains independent. This work leaves the Public production source, Admin, app dependencies, release configuration and submodule pins untouched.

The [connected review](../prototype/archive/README.md) reads the current public catalogue, Guestbook and CV. The [portable review](archive-evidence/ar06/nauatdev.html) is self-contained. Its 5,293,884 bytes have SHA-256 `45f4ae07dd572cd44a7c38929c4b0abca037a244076c91b796375e006e16b1e4`. Open it in a browser after saving the file locally. The four anonymous excerpts, offline document notice and empty calendar are deliberate limits. The connected review is authoritative for those screens.

## Changes to try

| Area | Interaction and source |
|---|---|
| Home | The greeting fits one line at the tested standard text sizes. [Optics](../prototype/archive/features/identity.js) use the same original WebP in natural light and under the amber projection. Hover and leave, or tap twice. A masked scan advances only through supplied roles. Focus, hover, manual motion preference, offscreen state, document visibility and dialogs govern automatic changes. A static role list remains available to assistive technology. |
| Meet Me in 30 Seconds | The [short profile](../prototype/archive/features/quick-profile.js) uses the public bio, designation and two recent positions. A recessed display, side dial, twin hinges and lower keys take cues from the supplied device references. It opens on demand in a centered native dialog or compact bottom sheet. Escape restores focus. About, CV and Contact remain direct links. |
| About | Turn the [identification pass](../prototype/archive/features/personnel.js) by click, tap, Space or Enter. Escape shows the front. Pointer travel controls the tilt and reflection. The machined [NRF plate](../prototype/archive/assets/art/PassFace.svg) frames the authentic portrait. The [reverse](../prototype/archive/assets/art/PassTree.svg) routes copper traces from the archive mark to the contacts. The decorative serial is local to the design. The biography, career and collaboration details remain outside the pass. |
| Chrono timeline | [The monitor](../prototype/archive/features/chrono.js) joins one signal segment per real milestone. The glass, copper rim, calibrated rail and contact points change orientation on compact screens. Scroll draws the path where CSS view timelines are supported. The full path remains visible elsewhere and with motion disabled. Focus or hover previews a record. Activation opens its details. Home previews three positions. About covers all 20 eligible records. |
| Guestbook | [The ledger](../prototype/archive/pages/guestbook.js) shows up to nine genuine notes, names, Jakarta dates and available photos. Notes advance one at a time after 6.5 seconds in view. Visitors can pause, use the arrows, Home or End, swipe, or open the full Guestbook. Failed thumbnails leave initials. |
| CV | [The document reader](../prototype/archive/pages/cv.js) uses the existing Admin renderer for the real PDF, one page with accessible text at a time. Previous, next, fit, zoom from 75% to 300%, fullscreen, retry and an explicit original PDF download share one viewer. There is no second HTML résumé. |
| Contact and footer | [One resolver](../prototype/archive/features/connections.js) checks the platform and parsed host before selecting a brand glyph. The six external/contact destinations use verified links. Ordinary websites use a globe. No hardcoded third-party promotion. Send Message and Book a Call retain their drafts. The local review cannot reserve a slot or submit a message. |
| Work, Publications and N.A.U. | The current showcases, case studies, publication summaries, communication tabs and local conversation continue to use their existing content paths. The typography and entrance treatment now match the other archive rooms. [Shared motion handling](../prototype/archive/features/motion.js) suspends both automatic Home timers when the guide opens. The separate Play link and soundtrack UI remain absent. |

The [design direction](DESIGN_DIRECTION.md), [interface inventory](COMPONENT_REGISTRY.md), [navigation](NAVIGATION.md), [route matrix](SITEMAP.md), [motion](MOTION_REGISTRY.md), [credits](ASSET_REGISTRY.md) and [ownership](AGENT_WORKFLOW.md) explain the boundaries. The [illustration atlas](archive-evidence/ar06/illustrations.html) and [guide poses](archive-evidence/ar06/guide.html) work offline. Current depth uses original SVG, lighting and CSS perspective. Production 3D work remains gated.

## Source checks

[Read results](archive-evidence/ar06/public-reads.json) and [contracts](API_CONTRACTS.md) cover the following public Admin reads. Counts describe the measurement on 30 December and are never UI defaults.

- `about` exposed seven roles, 46 skills and seven links. After the previously requested organization exclusion the preview retained four jobs, two education entries, five community records and three certifications. Six achievements and ten photos came from `achievements`. The owner portrait still matches its original SHA-256.
- `projects`, the three-item featured feed and the individual project reads covered all 25 published projects and 62 images. Seven featured records can appear on Work. The actual categories are Web Development, IoT & Hardware and Desktop Application. The five `blogs` entries are summaries linking to their original publishers.
- `guestbook` returned 27 public entries with 25 distinct allowed thumbnails. All 25 were read through opaque local handles. The server checked 13 JPEG and 12 PNG responses totaling 142,934 bytes. The browser never receives the upstream avatar addresses.
- Both `cv?page=N` responses contained 1440 × 2036 pixels and page text. The original PDF response passed its MIME and file signature checks at 52,325 bytes. Its signed location stays server-side.
- `bookings/available?days=21` returned no openings. Populated calendar, conflict, delay and pending examples exist only in isolated tests. All production requests were public reads. Sign-in, Turnstile, contact, reservations, Guestbook writes and model calls were never performed against production.

## Verification

| Gate | Evidence | Status |
|---|---|---|
| Functional | [359 HTTP checks, 28 Node tests, 17 Bun tests and 7 baseline tests](archive-evidence/ar06/checks.txt). [Browser journeys](archive-evidence/ar06/journeys.json) cover keyboard focus, both pass faces, the timeline, guest images, history, preserved drafts, CV, booking and assistant behavior. [Upstream faults](archive-evidence/ar06/boundaries.json) cover loading, delayed failure, retry, empty collections, missing roles and a single role. | Passed in review scope. |
| Visual and motion | [92 screenshots](archive-evidence/ar06/screens.json) and [six recordings](archive-evidence/ar06/recordings.json). The owner-supplied card and instrument references informed original drawings. The [dialog regression](archive-evidence/ar06/dialogTimers.json) reproduced both timers continuing behind N.A.U. and verified suspension and resumption. | Reviewed in Chromium. Owner decision pending. |
| Architecture | [File inventory against AR-05](archive-evidence/ar06/files.json), [boundaries](ARCHITECTURE.md) and [checks](archive-evidence/ar06/checks.txt). Formatting passed. Scoped runtime changes stay beneath `prototype/archive`. The same approved frontend and API boundary remain in place. | Passed for the prototype. |
| Performance and accessibility | [Browser layouts](archive-evidence/ar06/layout.json) covered 42 destinations at ten sizes, then 60 targeted checks at 15 widths. [Axe 4.14](archive-evidence/ar06/accessibility.json) reported no violations across 98 checks and six follow-ups. [Contrast samples](archive-evidence/ar06/contrast.json) cover seven compositions. [Measurements](PERFORMANCE_BUDGET.md) include connected transfer sizes and paint timings. | Local results only. Physical devices, field INP and production builds remain separate. |
| Reproduction and handoff | [Runbook](../prototype/archive/README.md), [portable verification](archive-evidence/ar06/portable.json), [compatibility](COMPATIBILITY_MATRIX.md) and [change control](CHANGE_CONTROL.md). The checked HTML passed 130 assertions per desktop and mobile run. All 101 image checks succeeded without subrequests, script errors or policy violations. | Reproducible candidate. No freeze or release. |

The hero nameplate measured 4.467 to 1 at its weakest sampled pixel without its text shadow. A lighter foreground raised that sample to 5.239 to 1. All 253 measured text regions with sufficient matching pixels met their thresholds across five widths. Transformed glyphs and clipped or occluded notes with fewer than six matching pixels were excluded. This is targeted evidence. Automated tools still flag manual review of textured backgrounds and ARIA relationships.

A test initially measured a moving profile dialog after a fixed delay. It now waits for the native animation to complete. All six standard-motion runs and the reduced-motion run passed. Native input also verified portrait hover, Tab, Space, Enter, Escape, focus restoration and CV fullscreen entry and exit.

## Media index

The owner-local export folder is `~/Documents/Media/nauatdev/Exports/portfolio-archive-ar06/`. It contains the compact and full review PDFs, 25 separate JPEG sheets, 92 original PNGs and six silent H.264 recordings. The sheets have bookmarks in both PDFs. The repository contains the evidence indexes only. Keeping the media local avoids publishing CV pages and visitor information.

| Sheets | Scope |
|---|---|
| 01 to 05 | Two-sided pass, 30-second profile, portrait modes, Chronomonitor and visitor notes |
| 06 to 10 | Work, Communication Station, CV pages, Publications and local assistant |
| 11 to 13 | 1280 × 800 laptop |
| 14 to 17 | 768 × 1024 tablet |
| 18 to 22 | 390 × 844 mobile |
| 23 to 25 | 360 × 800 compact mobile |

Desktop review uses 1440 × 900, with the first ten sheets also comparing important mobile states. The six clips in `recordings/` are `personnel.mp4`, `reception.mp4`, `chrono.mp4`, `ledger.mp4`, `pocket.mp4` and `guide.mp4`. These are real browser captures with scripted input. Their 30 fps export cadence makes no claim about device rendering speed. The Home, mobile, Guestbook and guide sequences were recorded again after the nameplate contrast and dialog timer corrections. The pass and timeline retained their verified clips. The export includes SHA256SUMS for checking the files.

## Next decision

Review this exact candidate before visual freeze. The [production privacy issue](archive-evidence/p0/privacy.md) remains open. Local Admin and Public changes are authorized only after the visual decision. Reconcile deployed Public revision `9abcb74` with the parent pin `eb9e9c6` before migration. A production build attempt in the current Public checkout returned exit 127 because the Astro executable is absent. No dependencies were installed. Previous isolated [P0 adapter evidence](P0_VERIFICATION.md) belongs to the pre-existing application.

The [phase plan](MASTER_IMPLEMENTATION_PLAN.md) preserves the security, integration and release gates. No merger, deployment or database change occurred. The earlier [portable foundation](archive-evidence/p1/nauatdev.html) remains available for direct comparison.
