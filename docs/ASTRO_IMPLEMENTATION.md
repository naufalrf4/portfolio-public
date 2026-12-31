# Public Astro implementation

This document is the current implementation contract for the Astro rebuild. The AR review documents remain historical evidence for the prototype and its offline studies.

## Runtime and data boundary

- Astro server output uses the Node adapter locally and the Cloudflare adapter when `CF_PAGES=1`.
- `src/lib/api.ts` is the only content client. It reads the Admin public API and unwraps the `{ success, data }` envelope.
- Public never connects to Postgres, RAG, or storage directly.
- `public/sw.js` is only a one-time compatibility shim for stale pre-Astro browser registrations. It unregisters itself and has no fetch or cache behavior.
- Production configuration is in `wrangler.toml`. `ADMIN_API_URL` is `https://admin.naufalrf.net` and `PUBLIC_MOCK_DATA` is `false`.
- Mock content is an explicit local fallback only. It is never selected by the production Wrangler variables.
- `getBlogs()` drops only the retired `repository.ipb.ac.id` cover host from image markup. The article's external URL stays available and the publication card uses the local fallback artwork.

The connected public reads are `/api/v1/public/about`, `/projects`, `/achievements`, `/blogs`, and `/guestbook`. Each returned HTTP 200 during the final production smoke check.

## Composition and ownership

`BaseLayout.astro` owns document metadata, the Astro client router, the shared masthead, footer, N.A.U. launcher, route transition, initial reveal, scroll progress, sticky masthead behavior, Jakarta clock and global lifecycle listeners.

Routes stay thin and compose feature views.

| Area | Owner |
|---|---|
| Home | `src/features/home/HomePage.astro` |
| About | `src/features/about/AboutPage.astro` |
| Work | `src/features/work/WorkArchive.astro` and project detail views |
| Contact | `src/features/contact/ContactPage.astro` |
| Chat | `src/features/chat/ChatPage.astro` |
| Guestbook | `src/features/guestbook/GuestbookPage.astro` |
| Publications | `src/features/publications/PublicationsPage.astro` |
| CV and auth | `src/features/cv` and `src/features/auth` |
| Shared shell | `src/components/layout`, `src/components/Assistant.astro`, `src/components/Guide.astro` |
| Visual language | `src/styles/*.css`, one layer per concern |
| Sound | `src/features/sound/index.ts` and `src/components/SoundButton.astro` |

Keep server data mapping in the feature that renders it. Shared components should receive already-normalized values and should not fetch Admin themselves.

## Prototype parity rules

- Desktop navigation is `Home → About → Work → Contact → More`.
- Compact navigation is `Home → Work → About → Contact → More`, rendered as the fixed five-slot dock.
- Home order is reception, toolkit, full oldest-first Journey, selected Work, notes, guestbook and closing.
- Home shows every production work record. The short profile is the only place that limits jobs.
- Work media uses `imageUrl` and falls back to `images[0].url` for the production API shape.
- About keeps the personnel pass, background, grouped capabilities, complete timeline, recognition strip and collaboration process.
- N.A.U. is a single launcher. `/chat` renders one full assistant and hides the global launcher.

## Motion and lifecycle

The shared route transition is a solid green layer with a centered N.A.U. destination title. It runs for client route changes and settles on `astro:page-load`. Reduced motion skips the layer and all nonessential animation.

`BaseLayout` calls `setup()` after the initial load and every Astro page load. That function owns the scroll listener, read progress, reveal observers and More disclosure listener. This prevents detached controls after client navigation. The masthead hides after downward scrolling past the threshold and returns on upward scroll or focus.

Feature scripts own only their local interaction. They must clean observers and timers when a route is replaced. Native scrolling remains the source of truth. No scripted wheel correction or render loop is required by the public site.

## Sound design

Sound is an optional interface layer. The single masthead Sound effects button is the enable/disable control. It is off by default and persists only in `localStorage` under `archive:sound`.

The local cues are short MP3 one-shots in `public/assets/sound/`.

| Cue | Interaction family |
|---|---|
| `select` | tabs, More and other archive choices |
| `projector` | portrait and identity transitions |
| `paper` | records, slips and disclosure controls |
| `terminal` | N.A.U. launcher and terminal actions |
| `confirm` | completed local state |
| `alert` | blocked or failed local state |

There is no ambient loop. Playback stops when the document is hidden, a new cue replaces the previous cue, or the user disables sound. Browser autoplay policy is respected.

## Verification

From `apps/public-astro` run:

```sh
bun run check
bun test src
bun run build
```

The final run completed with 0 check errors, 12 passing tests and a successful Astro build. The checker still reports three existing hints in `src/services/server/body.test.ts` because `await` has no effect on the synchronous type. They are unrelated to the Astro rebuild and do not fail the command.

The final browser smoke covered 1280 × 800 and 390 × 844. It checked Home, About, Work, Contact and Chat with production data, no horizontal overflow, no broken images, no console entries and no failed network entries. It also verified that More opens after Home → About client navigation.

## Change discipline

Keep the production deployment and Git pin unchanged until visual approval. Do not add credentials, signed media URLs, direct database calls, ambient audio or unused compatibility components.
