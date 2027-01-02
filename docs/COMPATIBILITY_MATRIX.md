# Public archive compatibility matrix

> **Historical record.** The checks planned for the prototype and the release. The [acceptance gate](QUALITY_GATES.md) and the [API contracts](API_CONTRACTS.md) replace it. Presence no longer exists on this site. Links to `archive-evidence/` and `prototype/archive/` open only on the owner’s machine, because those folders are not in Git.

AR-08 defines the current review scope. Compare the integrated site with the [deployed Public audit](P0_VERIFICATION.md) at `9abcb74`. The parent pin `eb9e9c6` has different Guestbook failure handling and analytics behavior. Preserve the main site and the separate 3D deployment throughout review.

**Security work remains deferred by the owner until visual approval.** The [privacy findings](archive-evidence/p0/privacy.md) remain open release blockers. P1 permits isolated interaction previews and allowlisted public reads. It does not authorize real sign-in, a submission, an Astro reset or a deployment.

## P1 review coverage

These rows define checks for the [portable review](archive-evidence/ar08/nauatdev.html) and the connected prototype. They describe expected behavior. Browser findings belong in the phase report.

| Area | Expected behavior | Regression cases |
|---|---|---|
| Navigation | The sticky desktop masthead uses Home, About, Work, Contact, More. The dock uses Home, Work, About, Contact, More. Follow the [navigation contract](NAVIGATION.md) for the six secondary labels. | Keyboard order, current page and parent, Escape, outside focus, breakpoint changes, safe areas and 44 × 44 pixel targets. |
| Routing | Resolve every [review destination and alias](SITEMAP.md) through the same route rules. | Direct GET and HEAD, trailing slashes, fragments, query cleanup, duplicate booking keys, case-sensitive IDs, missing records and unavailable collections. |
| Home | Keep the original projected portrait, automatic roles, primary 30-second profile, direct Work and Guestbook links, toolkit before selected work, journey, journal, visitor notes and closing contact actions. | Missing image or feeds, multiple present roles, tied years, cropped controls, deep scroll, interrupted motion, quiet mode, keyboard and focus return. |
| About | Show a reversible pass, the public biography, technical groups, experience, education, community, certifications, achievements, service details and CV access. | Check both faces, focus return, complete records, `#community`, `#services`, process and terms, missing logos, keyboard selection across awards and services, photo galleries and the retained festival project. |
| Work | The snapshot contains 25 real projects. Keep the featured order, searchable gallery, CMS categories, case studies, links and media. | Restore filters, search, page size, featured index and scroll. Check empty matches, missing images, keyboard galleries, interrupted detail reads and retry. |
| Publications | Five public records in the snapshot. Summary pages use Admin IDs and link to the publishers. | Preserve source and date, prefer supplied images, fall back to reviewed illustrations or typography, omit missing summaries and handle a missing record separately from a failed collection. |
| Catalogue | Connected reads use the [preview reader](../prototype/archive/server/public.mjs). The portable file uses bundled data. | Validate origin, paths, response shape and image sources. Reject arbitrary queries and writes. Reload without duplicates. Clear failed collections and preserve working ones. |
| CV | Connected reader uses the current Admin PDF page endpoint. The explicit file action returns original validated PDF bytes. Offline links back to About. | No duplicate text CV or signed link. Check navigation, zoom limits, fit, fullscreen and fallback, retry, oversized responses and invalid images. |
| Communication Station | Two mounted tabs retain separate drafts while switching. Eight verified FAQ answers and direct contact links remain available without a Guestbook preview. | Direct entry, reload, history, keyboard selection, validation, safe review text, edit, reset and local-only completion. |
| Booking | Read available Jakarta dates and require an explicit time. Show details, review and a clearly marked pending preview. | Empty schedule, failed read, cancellation, delayed response, stale slot, preserved details and a retry. Calendar fixtures run only in tests. |
| Guestbook | Show all supplied public entries, same-origin thumbnails or initials. Offline uses the approved anonymous excerpts. Sign-in and composition stay local. | Search after deep scroll, count, clear, empty and failed feeds, note focus, escaping, refresh, sign-out and return from sign-in help. No Google session or published note in review. |
| N.A.U. | The launcher and full page share the local conversation. Known answers use public records. The visitor confirms navigation to a form. | Unknown question, cancel, close, reopen, keyboard focus and narrow viewport. Keep conversation and forms out of URLs. |

Run the following checks from `prototype/archive/`. The HTTP suite starts and closes temporary loopback servers with a simulated Admin. It needs no production destination or credentials.

```sh
rtk proxy bun test tests/routes.test.js tests/slots.test.js
rtk proxy node --test tests/*.test.mjs
rtk proxy node tests/loopback.mjs
```

The [booking flow test](../prototype/archive/tests/booking-flow.js) runs in a connected loopback tab with test-only responses. The [layout checks](../prototype/archive/tests/browser.js) cover page controls and layout. The [independent browser checks](../prototype/archive/tests/independent/browser.js) cover navigation and interaction. Record viewport, mode and failures separately from unit results.

## Integration and release gates

The [API contracts](API_CONTRACTS.md) and [communication audit](archive-evidence/p0/communication-contract.md) preserve the deployed interface. AR-08 limits synthetic availability to test code. For production checks, use controlled identities and stub external effects until an authorized staging run.

| Boundary | Required verification | Phase |
|---|---|---|
| Astro adapters | Compare Cloudflare Pages and Node SSR headings, links, metadata, status codes and usable HTML without JavaScript. Test missing environment values, cold requests and server-only configuration in built assets. | P2 and P9 |
| Accessibility and performance | Verify keyboard and touch use, visible focus, contrast, reduced motion, hidden-tab cleanup and static fallbacks. Measure actual builds with the [performance budgets](PERFORMANCE_BUDGET.md). | P3 to P9 |
| CMS and media | Use Admin APIs for all public data. Check featured ordering, rich-text safety, partial failures, approved R2 images and private CV resolution. Keep database access server-side in the existing services. | P6 and P7 |
| Discovery | Exercise aliases, GET and HEAD, weighted Accept, HTML and Markdown, Vary, canonical Link, Open Graph, structured data, sitemaps, robots, RSS and `llms.txt`. Check partial outages and mixed-cache requests. | P7 |
| Identity | After approval, replace the legacy Public callback with a separate server exchange. Test clean redirects, session isolation, missing or replayed proof, delayed hydration and a callback outside the allowed origin. Preserve the independent 3D handoff. | Before enabling authenticated writes |
| Guestbook | Verify identity with Admin. Require fresh Turnstile proof, enforce moderation and restore the composer. Reject profile-only attempts. Distinguish an unsuccessful write from a successful write followed by a failed refresh. | P8 |
| Telemetry and logs | Verify one first-party pageview per navigation with visitor-local timezone. Use synthetic markers to inspect referrers, payloads, storage, browser output and both server log paths. Check direct proxy submissions separately. | P8 and P9 |
| Contact | Require name, email, subject and a trimmed message of 20 to 5,000 characters. Keep the visitor zone and a new contact challenge. Test invalid input, expiry, double submission, limits and an uncertain network result. | P8 |
| Booking | Use returned slot IDs and Jakarta dates, including midnight rollover and durations from 15 to 120 minutes. Preserve optional phone, notes and visitor zone. Require a fresh booking challenge. Test competing claims and trust `BookingResult.status` over the envelope message. | P8 |
| RAG | Preserve session, safe Markdown, sources and explicit action approval or rejection. Test stale actions, malformed input, transport errors and the 13th chat or seventh confirmation within a minute. Chat cannot post to Guestbook. | P8 |
| Presence | Verify normalized shared cursors, room changes and overview across two clients. Check health failure, reconnect, origin enforcement, movement limits and teardown. | P8 |
| Release | Run applicable root API suites and separate browser regressions against both artifacts with matching data. Retain the last working artifact and route map for rollback. Obtain owner deployment approval. | P9 |

The root suites under `e2e/features` include `admin-auth`, `public-write`, `rag-chat` and `presence`. Inspect targets and write behavior before running them. Follow [change control](CHANGE_CONTROL.md) for the visual freeze and release decisions.
