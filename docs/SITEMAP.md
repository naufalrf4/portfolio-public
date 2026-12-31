# Public archive sitemap

AR-08 governs the main portfolio at `naufalrf.net`. The [route resolver](../prototype/archive/routes.js) and [review snapshot](../prototype/archive/content/content.json) define **42 review destinations** on 30 December 2026. They include 11 fixed paths, a second Contact view, 25 projects and five publications. The connected edition follows the current public catalogue, so the counts can change.

The [portable review](archive-evidence/ar08/nauatdev.html) uses hash paths such as `#/contact?tab=booking`. The local server uses ordinary URLs. Both previews request `noindex,nofollow`. The [navigation contract](NAVIGATION.md) defines menu order, focus and history.

## Destinations

| Path | What visitors find |
|---|---|
| `/` | Introduction with portrait, 30-second profile and visitor shortcut, Engineering toolkit, Selected work, My journey, Latest publications, Guestbook preview, then Communication Station. |
| `/about` | Reversible personnel card, biography, technical expertise, five journey views, an interactive award gallery and a collaboration selector. Service offerings, process and collaboration terms live here. |
| `/projects` | Featured work, then a searchable image gallery with categories from the CMS. `#archive` jumps to the gallery. |
| `/projects/[slug]` | An engineering case study with available images, project links, technology, sections, selected diagrams and related work. The key is the exact Admin project slug. |
| `/contact` | Send Message, Book a Call, direct connections and eight common questions. The guestbook is available from global navigation. |
| `/contact?tab=booking` | Book a Call on the same Contact page. The connected preview reads the public calendar. The portable edition shows no slots and offers a message instead. |
| `/publications` | A featured publication, then illustrated book covers in Admin feed order. |
| `/publications/[id]` | A record keyed by the Admin blog ID. Show the title, publisher, publication date, optional image and available summary. Link to the publisher for the full work. |
| `/guestbook` | One searchable collection with matching count, a full-message reader and sign-in. The portable edition keeps reviewed anonymous excerpts. Preview notes stay in memory. |
| `/chat` | The full N.A.U. conversation shares the guide’s in-memory history. |
| `/cv` | Read the latest PDF one page at a time. Zoom, fit, fullscreen and original download in connected mode. Offline links to About. |
| `/auth/sign-in` and `/auth/error` | Guestbook sign-in preview and recovery. Neither page authenticates a visitor in P1. |
| `/404` | A missing-page explanation and a link home. Direct misses use HTTP 404. |

More also opens [Anonymous Message](https://ngl.naufalrf.net/), [Link in Bio](https://links.naufalrf.net/) and the independent [3D portfolio](https://3d.naufalrf.net/) in new tabs. CV remains available from About and the quick profile.

## Compatibility

| Incoming link | Destination |
|---|---|
| `/services` | `/about#services` |
| `/ai-chatbot` | `/chat` |
| `/auth/signin` | `/auth/sign-in` |
| `/#guestbook` | `/guestbook` |
| `/contact/meeting`, `/booking`, `/book-a-call` or `/contact#booking` | `/contact?tab=booking` |
| `/playground`, `/playground/[slug]` or `/projects/experiments/[slug]` | `/projects` |
| `/projects?category=experiments` | `/projects` through ordinary query cleanup |
| `/publications/drawing-with-two-signals` or `/publications/two-points-one-sensor` | `/publications` |

The deployed site has standalone Services, Chatbot and sign-in pages at the older paths. The other entries preserve earlier links and proposals. The [communication audit](archive-evidence/p0/communication-contract.md) explains the historic booking label. No query value from a callback establishes identity.

The [preview server](../prototype/archive/serve.mjs) redirects path aliases with HTTP 302 for GET and HEAD. The client handles fragments because browsers omit them from HTTP requests. Keep the home slash, remove trailing slashes on inner paths and keep only a single exact `tab=booking` on Contact. Duplicate tab keys select Send Message. Preserve valid section anchors separately.

Project slugs and publication IDs match case exactly. A missing record in a successful collection returns 404. A failed collection lookup on direct entry returns 503 with a retry path. If a project detail read fails after the list loads, retain the summary and show a retry or an unpublished notice. See the [route tests](../prototype/archive/tests/routes.test.js) and [HTTP checks](../prototype/archive/tests/loopback.mjs).

## Production discovery

The [deployed baseline](P0_VERIFICATION.md) publishes static pages and project details in its sitemap. For the integrated archive, replace moved destinations with their canonical URLs. Use one canonical `/contact` for both views. Keep authentication, private conversations, temporary download links, errors, redirects, filters and fragments out of feeds. Preserve public page discovery during partial CMS outages.

Before release, check metadata, structured data, Open Graph, canonical links, HTML and Markdown negotiation, `/sitemap.xml`, `/sitemap-index.xml`, `/robots.txt`, `/rss.xml` and `/llms.txt` on both Astro adapters. The [compatibility matrix](COMPATIBILITY_MATRIX.md) tracks those checks.
