# Archive component registry

These are the interfaces of the [AR-08 prototype](../prototype/archive/). They describe actual code. Stabilize the visual direction before defining the Astro component API. The separate 3D portfolio owns its own UI.

## Shell

| Boundary | Interface and invariant |
|---|---|
| [Router](../prototype/archive/routes.js) | `resolveRoute(input, inventory)` returns the page, item, canonical path, safe query and section. Only catalogue entries become details. Alias handling is shared with the loopback server. |
| [Application](../prototype/archive/app.js) | A view returns HTML. Its optional mount accepts the main landmark, route AbortSignal and context. It may return a function that synchronizes tabs or anchors without remounting. The app owns focus, history, motion suspension and PDF fallbacks. |
| [Navigation](../prototype/archive/features/navigation.js) | `navigation()` creates the wordmark, primary row, More disclosure, Jakarta clock and footer once. Its returned function sets the active route. It moves the actual links when the media query changes. Follow the [keyboard contract](NAVIGATION.md). |
| [UI helpers](../prototype/archive/ui.js) | Escape text, render authorized asset references, identify missing feeds, build labeled actions and reflect system and visitor motion preferences. The status lamp reads the profile field only. |
| [Content](../prototype/archive/content/data.js) | `loadCatalog()` maintains stable bindings for page modules. Empty arrays are distinct from a failed read. Fetch details and availability only on demand. No role, position or slot is synthesized. |
| [Public reader](../prototype/archive/server/public.mjs) and [presenter](../prototype/archive/server/catalog.mjs) | The server enforces a finite origin and path set, projects fields and reads the CV without returning its signed URL. The presenter maps known images to local files, applies the owner's exclusion and parses project headings. No upstream credentials enter this path. |

## Identity and interpretation

| Component | Inputs, behavior and ownership |
|---|---|
| [Portrait optics](../prototype/archive/features/identity.js) | The projector art stays fixed behind two registered layers of the original photograph. `aperture()` provides one toggle. `reflect()` owns pointer sampling and restores neutral lighting. The personnel pass reuses the same matte. |
| [Personnel pass](../prototype/archive/features/personnel.js) | `personnel()` composes the front, monogram, portrait, profile designation and etched reverse. `mountPersonnel` controls one pressed state, Escape and tilt. The serial belongs to the design. |
| [Quick profile](../prototype/archive/features/quick-profile.js) | `quickButton()`, `quickProfile()` and `mountQuickProfile()` share the profile identity, three newest work records, newest education and three newest awards. Empty groups disappear. Without the name or summary, Work takes first position. Each open starts at the top of the reading pane. |
| [Role line](../prototype/archive/features/identity.js) | `roles()` renders one static accessible list. Zero roles omit the line, one stays static and multiple enable Next. Only intentional changes reach the live region. Failed reads offer retry. The observer, keyboard focus, dialog, visibility and motion preference govern the timer. |
| [N.A.U.](../prototype/archive/assets/guide/guide.js) | `guide(state)` creates a noninteractive SVG with a shared pixel grid and no fragment IDs. The host owns text equivalents and triggers. Idle, welcome, greeting, listening, thinking, speaking, success, confused, error, minimized and goodbye are available on the [pose sheet](archive-evidence/ar08/guide.html). |
| [Conversation](../prototype/archive/features/assistant.js) | A compact launcher, native modal and dedicated page share one draft and bounded in-memory history. No auto-open. Minimize the dialog or press Escape. No visibility preference. `answer(text)` reads public records and may suggest a destination. The visitor must confirm the handoff. Production requires the existing RAG confirmation path. |
| [Destinations](../prototype/archive/features/connections.js) | `profileChannels()` verifies both platform and host for GitHub, LinkedIn and Instagram and validates profile email. `socialLinks()` renders these channels in Contact and the footer. Ignore websites. Navigation owns Anonymous Message, Link in Bio and the 3D portfolio. |

## Editorial pages

| Surface | Content contract and interactions |
|---|---|
| [Home](../prototype/archive/pages/home.js) | Seven sections in [reading order](SITEMAP.md). The guestbook shortcut uses up to three existing portrait marks, or a notebook glyph if no photo is supplied. First visits present the person and offer a direct route to the full archive. |
| [Toolkit](../prototype/archive/features/toolkit.js) | `workbench()` and `mountWorkbench()` own the compact four-key display. `expertise()` and `mountExpertise()` own the full skill group disclosures. Both use the same Admin categories, illustrations and fragment identifiers. |
| [Arrivals](../prototype/archive/features/arrival.js) | `openingCue()` resolves a safe section label while reading data. `destination()` supplies the resolved prompt and pose. `introduce()` targets the launcher, cancels on user input or teardown and never opens a modal. |
| [Work](../prototype/archive/pages/work.js) | Published flagship records, then the screenshot gallery with real categories, search and incremental batches. Preserve slide, local search, batch count and scroll on Back. Queries stay in memory. |
| [Case study](../prototype/archive/pages/work.js) | `project(item)` renders the public summary, links, gallery and related records. Fetch the body by slug and present its actual sections with in-page navigation. Three source-backed process diagrams. A missing section stays absent. |
| [Gallery](../prototype/archive/pages/work.js) | `gallery(images,name)` is shared with awards. Thumbnails select media. A native dialog supports arrow keys and Escape. No empty lightbox for absent media. |
| [About](../prototype/archive/pages/profile.js) | Profile, categorized skill disclosures, five history views, award selector in reverse date order, service channel selector, collaboration terms and process. Reuses the Home tool and history modules. |
| [Chronomonitor](../prototype/archive/features/chrono.js) | `chrono(true)` previews three recent positions. `chrono()` groups all verified work, education, community, certification and award records. Each button has a description and opens its own native dialog with full supplied text and media. |
| [PDF reader](../prototype/archive/pages/cv.js) | `mountCV` coordinates one pending page, zoom, keyboard pagination and fullscreen. [Page validation](../prototype/archive/server/cv.mjs) checks numbering, text and PNG envelope. The connected viewer retries failures. Offline explains the limitation. |
| [Publications](../prototype/archive/pages/journal.js) | The newest record leads the illustrated edition. Select an actual publisher image first, then an optional SVG keyed by exact blog ID. `noteIndex(limit,list)` is shared with Home and the article footer. Detail presents the publisher, date, supplied summary and canonical external reading destination. |
| [Guestbook](../prototype/archive/pages/guestbook.js) | `boardPreview()` displays up to nine notes. `mountBoard` manages movement and pause. The dedicated board filters the complete returned collection in place, preserves initials on image failure and supports local sign-in and composition. Both views open notes in a dialog. Contact omits the board. |
| [Discovery](../prototype/archive/features/metadata.js) | `archiveHead` produces canonical, title, description, Open Graph and JSON-LD for initial requests and local navigation. Only verified public fields enter the graph. |

## Communication Station

| Boundary | State and guardrails |
|---|---|
| [Channel selector](../prototype/archive/pages/station.js) | `mountContact` owns two labelled tab panels. Roving tab focus, arrow keys, Home, End, history and `?tab=booking` share one selection. Keep both panels mounted. Teleprinter and telephone are decorative. The adjacent FAQ uses the verified service catalogue. |
| [Field helpers](../prototype/archive/features/forms.js) | Label fields, apply constraints, focus the first invalid field and explain how to correct it. Local review safely renders user text, then offers edit or a clearly identified demonstration. |
| [Calendar](../prototype/archive/features/booking.js) | Progress from date to time, details, review and a local pending example. Fetch on entry and check selection again before completion. Retain drafts when the chosen time disappears. Do not enable local samples in the regular UI. |
| [Slot policy](../prototype/archive/features/slots.js) | Resolve Jakarta starts and actual durations. Preserve selection only if identity, date, time and length still match. Map validated status, conflicts, expired verification, throttling, validation and unavailability independently. A positive HTTP envelope alone cannot signal confirmation. |
| [QA fixtures](../prototype/archive/tests/states.js) | A loopback-only reviewer can display labeled fictional slots and isolated outcomes. The normal app and portable export never import this module. |

[Asset sources](ASSET_REGISTRY.md), [motion timing and interruption](MOTION_REGISTRY.md), [production boundaries](API_CONTRACTS.md) and [regression evidence](AR08_REVIEW.md) are maintained separately.
