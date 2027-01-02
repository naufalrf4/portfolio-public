# nauatdev · AR-05 review

> **Historical record.** The AR-05 review of the design prototype. [DESIGN.md](../DESIGN.md) describes the design that shipped. Links to `archive-evidence/` and `prototype/archive/` open only on the owner’s machine, because those folders are not in Git.

**30 December 2026 · P1 visual candidate · Open for review**

[Open the standalone portfolio](archive-evidence/p1/nauatdev.html) in a browser. The file is the review reference. Its SHA-256 is `3183d8f6f57e38da9668c2e0871bf1467e72046242e2b05392f67160d1fb298e`. The [connected review](../prototype/archive/README.md) reads the current public catalogue. Visitors, schedules and content can change between reads.

This document covers naufalrf.net only. The independent playable experience and both Git pins are unchanged. The brief supersedes AR-04 and excludes standalone play, research filters, speculative activities and all soundtrack features. Existing historical material outside the archive is preserved.

## Decision record

| Gate | Evidence | Status |
|---|---|---|
| Functional | [HTTP and source tests](archive-evidence/p1/checks.txt), [interaction tests](archive-evidence/p1/journeys.json), [offline verification](archive-evidence/p1/portable.json) | Connected public reads and isolated demonstrations verified. Production authentication, writes and RAG are gated. |
| Visual and motion | [Direction](DESIGN_DIRECTION.md), [timing](MOTION_REGISTRY.md), [recordings](#interaction-recordings), [captures](#screens) | Browser review completed. Owner decision outstanding. |
| Architecture | [Boundary](ARCHITECTURE.md), [components](COMPONENT_REGISTRY.md), [contracts](API_CONTRACTS.md), [asset integrity](archive-evidence/p1/assets.json) | Scoped to standalone HTML, CSS, JS, JSON, SVG and local review tooling. |
| Performance and accessibility | [Timing](archive-evidence/p1/performance.json), [Work sampling](archive-evidence/p1/pacing.json), [layout](archive-evidence/p1/layout.json), [axe](archive-evidence/p1/accessibility.json) | Prototype evidence. Physical devices, assistive technology and production budgets remain open. |
| Documentation and regression | [Acceptance](QUALITY_GATES.md), [ownership](AGENT_WORKFLOW.md), [change control](CHANGE_CONTROL.md), [inventory](archive-evidence/p1/files.json) | Candidate recorded. No freeze, commit, push or release. |

## What changed

- **Home.** A warm ceiling light and bronze optics frame the owner's actual portrait. Pointer entry reveals the natural photograph. Exit restores the amber projection. Tap or keyboard toggles the same aperture. The exact greeting sits above a manually controllable role scan. A single static list serves assistive technology. Empty, failed and single-role responses do not produce invented roles.
- **Seven Home sections.** Reception leads to real project interfaces, four illustrated tool selectors, professional history, writing, public comments and two direct Contact actions. The detailed information remains available from the [sitemap](SITEMAP.md).
- **About.** A dimensional personnel card starts with the color photograph. Biography, five tool families, four history views, education, six newest-first achievements and collaboration disclosures remain readable. The public CV is requested only on intent.
- **Work.** Three Home selections, seven featured projects, 25 archive records, gallery evidence and category filters. The remaining categories are Web Development, IoT & Hardware and Desktop Application. AI and infrastructure work remains under the categories published by its author. Search stays in browser history state and out of the URL. Case studies use 100 actual sections across all 25 slugs. Published challenges, decisions and outcomes are presented where documented. The CMS does not supply independent metrics or an architecture field for every project. MonevHub, SIMONAIR Web Dashboard and Indonesia Human Development Center have source-based flow diagrams.
- **Publications.** A receding library and a typeset issue index lead to five article summaries. Original articles stay with their publishers. Internal pages use the public ID.
- **Communication Station.** Change between Send Message and Book a Call using the channel selector or `/contact?tab=booking`. Both panels stay mounted. Button, arrow, Home and End navigation, edits, Back and Forward preserve the active draft. Direct contact options, six recognizable social controls, eight existing questions and a guestbook preview follow the console.
- **N.A.U.** A translucent folded file character changes expression as the visitor interacts. The launcher appears beside the reading area on desktop and in the upper strip on mobile. It can be dismissed and restored without trapping the visitor. More always offers the dedicated conversation. The [character study](archive-evidence/p1/guide.html) includes front, side and three-quarter views, eleven poses, rig notes and a conversation storyboard. The [motion study](../prototype/archive/assets/guide/proof/guide-motion.mp4) is separate from the new interaction captures.
- **Wayfinding.** The [navigation rules](NAVIGATION.md) preserve Home, About, Work, Contact, More on desktop. The safe-area-aware mobile order is Home, Work, About, Contact, More. More contains Publications, Guestbook, Download CV, Ask N.A.U. and Explore 3D Portfolio. Legacy booking, service, chatbot, sign-in and retired prototype routes have explicit destinations.

## Data and limits

The [read audit](archive-evidence/p0/production-read.md) and [contract table](API_CONTRACTS.md) give endpoints, filters, validation and error handling. Connected data comes from public Admin GETs through the local server. There is no database connection, privileged configuration in the browser, identity callback, login provider or production mutation. The live preview does not replace a failed collection with stale snapshot records.

| Source | Verified use |
|---|---|
| `/api/v1/public/about` | Seven role strings, 46 skills and 15 source history entries. AR-05 excludes one organization and mentions of it while retaining the verified festival project. Fourteen timeline entries remain. Six destinations are drawn from the seven profile links. |
| `/api/v1/public/projects`, `?featured=true&limit=3`, `/projects/{slug}` under the same prefix | 25 slugs, 62 ordered project images, three selected and seven flagged records. No extra experiment or research category. |
| `/api/v1/public/blogs?limit=50` | Five external articles. Only the summaries are available locally. |
| `/api/v1/public/achievements` | Six awards, ten photos and available external evidence. |
| `/api/v1/public/guestbook` | 26 approved entries during review. The connected view uses display names with initial seals. The standalone file includes four previously selected anonymous excerpts. No avatar service, email or sign-in token is needed. |
| `/api/v1/public/bookings/available?days=21` | The actual response contained no open dates. The live view offers a refresh or a message. Illustrated calendar states are restricted to the browser tests. |
| Owner-supplied photograph and published CV | The original 1024 × 1024 portrait matched byte for byte. The connected reader validated a 52,325-byte PDF. It returns PDF bytes without disclosing a signed URL. The standalone file offers a printable profile. |
| Published Public service catalogue | Verified collaboration topics, terms and FAQs from the deployed source. No private contract or invented response deadline. |

All contact, booking, sign-in, guestbook writing and conversation actions in the review are local. No message, model call, Google sign-in, reservation, verification token or calendar invitation was sent. The guide resolves public catalogue questions and asks permission before a navigation handoff. The existing RAG prompts, confirmation service and knowledge base are untouched. Production must retain the real authorization checks and the two distinct Turnstile actions. A success envelope with `PENDING` stays pending. Only an explicit confirmed result supports a confirmed state.

[The university repository record](https://repository.ipb.ac.id/handle/123456789/179283?show=full) matched the indexed title and author. The review browser could not reach the external repository directly. The archive preserves the identifier with HTTPS. An external site's uptime cannot be certified from this run.

## Screens

The [screen inventory](archive-evidence/p1/screens.json) records the viewport and route for each frame. Browser captures are DPR 2. Dimensions below are CSS pixels. The screenshot set is separate from the ten-size layout sweep.

| Page | 1440 × 900 | 768 × 1024 | 390 × 844 | 360 × 800 |
|---|---|---|---|---|
| Home | [Desktop](archive-evidence/p1/screens/desktop/home.png) | [Tablet](archive-evidence/p1/screens/tablet/home.png) | [Mobile](archive-evidence/p1/screens/mobile/home.png) | [Compact](archive-evidence/p1/screens/compact/home.png) |
| About | [Desktop](archive-evidence/p1/screens/desktop/about.png) | [Tablet](archive-evidence/p1/screens/tablet/about.png) | [Mobile](archive-evidence/p1/screens/mobile/about.png) | [Compact](archive-evidence/p1/screens/compact/about.png) |
| Work | [Desktop](archive-evidence/p1/screens/desktop/work.png) | [Tablet](archive-evidence/p1/screens/tablet/work.png) | [Mobile](archive-evidence/p1/screens/mobile/work.png) | [Compact](archive-evidence/p1/screens/compact/work.png) |
| Contact | [Desktop](archive-evidence/p1/screens/desktop/contact.png) | [Tablet](archive-evidence/p1/screens/tablet/contact.png) | [Mobile](archive-evidence/p1/screens/mobile/contact.png) | [Compact](archive-evidence/p1/screens/compact/contact.png) |
| Public availability | [Desktop](archive-evidence/p1/screens/desktop/booking.png) | | [Mobile](archive-evidence/p1/screens/mobile/booking.png) | [Compact](archive-evidence/p1/screens/compact/booking.png) |
| Publications | [Desktop](archive-evidence/p1/screens/desktop/publications.png) | [Tablet](archive-evidence/p1/screens/tablet/publications.png) | [Mobile](archive-evidence/p1/screens/mobile/publications.png) | [Compact](archive-evidence/p1/screens/compact/publications.png) |
| Guestbook | [Desktop](archive-evidence/p1/screens/desktop/guestbook.png) | | [Mobile](archive-evidence/p1/screens/mobile/guestbook.png) | |
| N.A.U. | [Desktop](archive-evidence/p1/screens/desktop/chat.png) | | [Mobile](archive-evidence/p1/screens/mobile/chat.png) | [Launcher open](archive-evidence/p1/screens/compact/guide.png) |

At 1280 × 800, inspect [About](archive-evidence/p1/screens/support/about.png), [Publications](archive-evidence/p1/screens/support/publications.png), the [project](archive-evidence/p1/screens/support/project.png), [article](archive-evidence/p1/screens/support/article.png), [CV](archive-evidence/p1/screens/support/cv.png), [identity preview](archive-evidence/p1/screens/support/sign-in.png), [auth error](archive-evidence/p1/screens/support/error.png) and [404](archive-evidence/p1/screens/support/404.png).

| Interaction | Evidence |
|---|---|
| Photo and menus | [Natural color](archive-evidence/p1/screens/states/portrait-color.png), [mobile photo](archive-evidence/p1/screens/states/portrait-mobile.png), [desktop menu focus](archive-evidence/p1/screens/states/more-desktop.png), [mobile menu](archive-evidence/p1/screens/states/more-mobile.png), [360 px menu](archive-evidence/p1/screens/compact/more.png) |
| Reception | [Selected work](archive-evidence/p1/screens/states/selected.png), [tool selectors](archive-evidence/p1/screens/states/toolkit.png), [timeline](archive-evidence/p1/screens/states/timeline.png), [closing](archive-evidence/p1/screens/states/closing.png) |
| Project evidence | [Filtered catalogue](archive-evidence/p1/screens/states/archive.png), [second image in viewer](archive-evidence/p1/screens/states/lightbox.png) |
| Personnel | [Skill disclosure](archive-evidence/p1/screens/states/skills.png), [awards](archive-evidence/p1/screens/states/awards.png), [collaboration](archive-evidence/p1/screens/states/collaboration.png) |
| Communication | [Links and FAQ](archive-evidence/p1/screens/states/social.png), [message review](archive-evidence/p1/screens/states/message-review.png), [local completion](archive-evidence/p1/screens/states/message-result.png) |
| Guide | [Project response](archive-evidence/p1/screens/states/guide.png), [handoff confirmation](archive-evidence/p1/screens/states/confirm.png), [visitor ledger](archive-evidence/p1/screens/states/visitor.png) |
| Test calendar | [Date](archive-evidence/p1/screens/calendar/choose-date.png), [time](archive-evidence/p1/screens/calendar/time.png), [selection](archive-evidence/p1/screens/calendar/selected.png), [details](archive-evidence/p1/screens/calendar/details.png), [review](archive-evidence/p1/screens/calendar/review.png), [pending](archive-evidence/p1/screens/calendar/pending.png) |
| Mobile test calendar | [Date](archive-evidence/p1/screens/calendar-mobile/choose-date.png), [time](archive-evidence/p1/screens/calendar-mobile/time.png), [selection](archive-evidence/p1/screens/calendar-mobile/selected.png), [details](archive-evidence/p1/screens/calendar-mobile/details.png), [review](archive-evidence/p1/screens/calendar-mobile/review.png) |
| Isolated outcomes | [Expired verification](archive-evidence/p1/screens/calendar/expired.png) and [confirmed call](archive-evidence/p1/screens/calendar/confirmed.png) are separate visual examples created in a test fixture. Neither is a real result. |

## Interaction recordings

These silent MP4 recordings capture the actual connected review in Chromium with scripted browser inputs. The [encoding report](archive-evidence/p1/recordings/verification.json) gives file sizes and frame counts. Each video was decoded end to end. The final label colors in About and Publications were adjusted after the recordings. Refer to the updated screenshots for those two details. The export uses a constant 30 fps timebase. Browser frame delivery is measured separately.

| Recording | Size and duration | What to inspect |
|---|---|---|
| [Desktop walkthrough](archive-evidence/p1/recordings/desktop.mp4) | 2560 × 1600, 46 s | Projection and original photo, role scan, workbench, flagship slides, category filter, case gallery, ID card, timeline, reading room and a guide handoff to the public calendar. |
| [Mobile walkthrough](archive-evidence/p1/recordings/mobile.mp4) | 780 × 1688, 30 s | Compact navigation, More, local sign-in and comment, message and calendar tabs, FAQ and N.A.U. |
| [Communication Station](archive-evidence/p1/recordings/station.mp4) | 2880 × 1800, 22 s | Message review and edit, live empty schedule, preserved draft, then the visibly marked local date, time, details, review and pending flow. |

## Verification details

All checks below used the standalone archive. The browser was Chromium 159 on Linux at device pixel ratio 2. The [review commands](../prototype/archive/README.md) specify separate server, offline, script and accessibility paths. The project and publication counts are a snapshot.

| Check | Result |
|---|---|
| Bun | 17 archive tests, 1,130 assertions. Seven separate P0 regression tests, 56 assertions. |
| Node | 17 read-boundary and content adapter tests. All passed. |
| HTTP | 359 local checks using a mock Admin target and a snapshot host. All 40 attempted writes were rejected locally with 405. No write tests targeted production. |
| Rendering | 42 destinations at ten sizes, 420 combinations. Verified desktop and mobile order, document width, unique IDs, target geometry and missing media. All 25 project details were fetched in batches of five through the reader, then reused within this isolated test page. The direct cold-load study below was separate. |
| Browser journeys | 45 interactions plus 30 isolated communication assertions and three history scenarios at both 1440 × 900 and 390 × 844. Time changes, expired slots, preserved details, retries and incomplete outcomes use synthetic fixtures. Five additional states of the labelled mobile calendar were visually reviewed. |
| Offline | 127 independent assertions per layout at 1440 × 956 and 390 × 900. Export matched a fresh build. 103 embedded assets, zero subrequests, script errors or policy violations during the check. |
| Accessibility | axe-core 4.14.0 across 14 routes and ten additional states at each of two sizes. Zero reported violations across 48 runs. Manual follow-up covered 163 foreground samples and verified the dialog control relationship. These samples do not certify every background. |
| Character and motion | All eleven expressions have isolated SVG and ID checks. Browser tests check pause, resume, preferences, dismissal, cancellation, offscreen behavior, route interruption and fallback when an observer is unavailable. |
| Asset checks | 19 external SVG files parsed. No embedded raster, scripts, external references or broken fragment IDs detected. Eight recorded asset digests and the source portrait matched. The separate inline N.A.U. drawing is covered by its rig tests. |

### Corrections during review

- The header initially moved the main landmark by 83 CSS px at desktop width. Reserving the masthead before content arrives removed that displacement. The role line also reserves the longest published designation.
- A recorded Work transition masked most of a project while the new slide appeared. The replacement keeps the screenshot visible and moves it into register. Paper grain now tiles on the document background. A temporary comparison with the fixed blend disabled isolated a substantial compositor cost. In the final four 1.95-second runs at 1280 × 800, each median animation frame interval was 17 ms, with 95th percentiles of 33 to 50 ms. Baseline medians were 50 ms. The machine was shared. This diagnostic cannot establish a refresh rate on other devices.
- The Publications title now has a stronger local shadow field. [Sampled contrast](archive-evidence/p1/contrast.json) at 390 px increased from 2.75 to 5.16 for the About label and from 4.23 to 5.34 for the reading room. [Follow-up checks](archive-evidence/p1/color-regression.json) cover the two color changes.
- Actual pointer entry reached opacity 1 on the color image and departure returned it to 0. Opening More moved focus to Publications. Tab reached Guestbook and Escape returned focus to More. The clock now includes a readable Jakarta prefix. The launcher references an existing native dialog and returns focus when minimized. Test scripts cover an interruption followed by a second turn.
- In the connected reader, only an empty date map was available. The isolated fixture uses two different durations to check the controls. Its demonstration receipts deliberately distinguish a pending call, an expired check and an explicitly confirmed response. None produces an upstream action.

### Performance and outstanding checks

[Five-run medians](PERFORMANCE_BUDGET.md) on the connected preview were 1,040 ms for Home at 390 × 844 and 1,012 ms at 1440 × 900. The MonevHub detail medians were 744 ms and 736 ms. Median mobile Home transfer was 458,851 encoded body bytes, including 47,491 bytes of JavaScript. CLS was at most 0.000065 across the 20 measured navigations. The standalone HTML includes all destinations and has a separate cost. Field INP was not measured.

The candidate needs owner visual review. Mobile widths were emulated in a desktop browser. Real-device touch, cutouts, virtual keyboard behavior, VoiceOver, TalkBack, physical zoom and final contrast certification remain open. No release-level performance claim follows from local timing. The artwork is vector and CSS depth. There is no GLB, Blender production rig or active WebGL renderer in this iteration. The original guide is usable without a GPU scene.

## Files and handoff

The [file inventory](archive-evidence/p1/files.json) records the current review tree, documents and evidence with byte counts and SHA-256 hashes. Runtime work is confined to [prototype/archive](../prototype/archive/README.md). The application entry and views use separate `pages`, `features`, `content`, `styles`, `assets`, `media`, `server`, `tools` and `tests` directories. [The asset registry](ASSET_REGISTRY.md) and [illustration sheet](archive-evidence/p1/illustrations.html) identify sources and editable layers. The Public and root instructions, integration notes and project tracker document the decision and boundary.

**Do not deploy this candidate.** The audited Pages source was `9abcb74`, ahead of the checked-out `eb9e9c6`. Preserve that deployed work before an Astro migration. The [P0 security report](P0_VERIFICATION.md) documents a legacy Guestbook handoff carrying credentials and email through a URL, pre-hydration referrer exposure and insufficient validation at the analytics proxy. The owner authorized the local Public and Admin repair only after approving the visual direction. It remains a release blocker. Existing production handlers, shared tokens, databases, Turnstile, analytics, cloud configuration, lockfiles and the playable site were not modified.

After review, record a decision on this digest in [change control](CHANGE_CONTROL.md). Before release require controlled security retests, both production adapters, RAG and form tests, SEO checks, accessibility and performance evidence, CI and separate owner deployment approval. Rollback of this review is limited to the isolated study and its own documentation changes. No data rollback or deployment is necessary.
