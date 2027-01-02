# Implementation rules

How the shipped Astro site is put together. [Architecture](ARCHITECTURE.md) covers the system around it.

## Who owns what

| Area | Owner |
|---|---|
| Head, shell, opening screen, route cover, reveals, clock, More menu | `src/layouts/BaseLayout.astro` |
| Header and footer | `src/components/layout/` |
| Home, About | `src/features/home/HomePage.astro`, `src/features/about/AboutPage.astro` |
| Work | `src/features/work/WorkArchive.astro`, `ProjectDetail.astro` |
| Publications | `src/features/publications/Publications.astro`, `PublicationDetail.astro` |
| Contact and booking | `src/features/contact/` |
| Guestbook and sign-in | `src/features/guestbook/`, `src/services/guestbook/`, `src/pages/auth/` |
| Assistant | `src/features/assistant/`, `src/components/Assistant.astro`, `Companion.astro`, `Guide.astro` |
| CV | `src/pages/cv.astro`, `src/pages/api/cv.ts` |
| Tabs, galleries, filters, dialogs on Home, About and Work | `src/lib/page-interactions.ts` |
| Sound | `src/features/sound/index.ts`, `src/components/SoundButton.astro` |
| Analytics | `src/features/telemetry/`, `src/lib/analytics.ts` |

Pages stay thin: load data, set metadata, render one feature view. Shared components receive finished values and never fetch.

## Client scripts

Astro's `ClientRouter` swaps the page without a reload. Only the N.A.U. launcher and the route cover persist. Everything else is a new element after each navigation.

- Mount on `astro:page-load`, and mark an element so it is bound once.
- Keep a listener on `document` only if it looks up its elements when it runs.
- Remove observers, timers and pending requests when the page is swapped.
- The page must be readable without JavaScript. Forms, tabs and the assistant need it.

## Content rules

- Home order: introduction, toolkit, journey, selected work, publications, guestbook, contact.
- Home shows every work record, oldest first. The quick profile shows current roles first and is the only short list.
- Project images use `imageUrl`, then the first gallery image. Known CMS images map to local files in `src/content/images.json`.
- A publication on a retired host links to its own summary page instead of a dead address.
- Text from the CMS is escaped. Links are checked with `safeHref` before they reach an `href`.

## Sound

Six short MP3 files in `public/assets/sound/` play on clicks and form results after the visitor turns sound on. A new cue replaces the current one. Sound stops when the tab is hidden.

| Cue | Used for |
|---|---|
| `select` | Tabs, filters with a tab role, the More menu |
| `projector` | Portrait, photo thumbnails, next role |
| `paper` | Quick profile, journey records, full notes, disclosures |
| `terminal` | Opening N.A.U. |
| `confirm` | A completed form |
| `alert` | A refused or failed form |

## Service worker

`public/sw.js` only removes the service worker of the site before the rebuild. It caches nothing. Keep it until old registrations are unlikely.
