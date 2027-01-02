# Sitemap

Routes of `naufalrf.net`. `src/pages` and `src/lib/routes.ts` are the authority. [Navigation](NAVIGATION.md) describes the menu.

## Pages

| Path | What visitors find |
|---|---|
| `/` | Introduction with portrait and quick profile, engineering toolkit, journey, three featured projects, three publications, a guestbook preview and ways to get in touch. |
| `/about` | Identity card, background, technical skills, journey in four categories, achievements and how to work together. Anchors: `#skills`, `#experience`, `#achievements`, `#services`, and one per skill group. |
| `/projects` | The first project as the featured record, then every project with a category filter and search. |
| `/projects/[slug]` | One project: summary, links, photo gallery, text and a record of category, stack and date. |
| `/publications` | The newest publication, then the earlier ones. |
| `/publications/[id]` | Title, source, date and summary of one publication, with a link to the original when it is still online. |
| `/contact` | Message form, direct links and common questions. `/contact?tab=booking` opens the booking calendar on the same page. |
| `/guestbook` | Sign-in, the note form, and every visible note with search. |
| `/chat` | N.A.U. as a full page. |
| `/cv` | The current CV as a PDF, with Open and Download. |
| `/auth/sign-in`, `/auth/error` | Guestbook sign-in and help. Not indexed. |
| 404, 500, 503 | Missing record, unexpected error, and content that cannot be loaded right now. Not indexed. |

The More menu also opens [Anonymous message](https://ngl.naufalrf.net), [Link in bio](https://links.naufalrf.net) and the [3D portfolio](https://3d.naufalrf.net).

## Old addresses

The middleware answers with a 301, or a 302 when the address has a query. `www.naufalrf.net` also redirects here once its DNS record and Pages custom domain exist.

| Incoming | Destination |
|---|---|
| `/services` | `/about#services` |
| `/ai-chatbot` | `/chat` |
| `/auth/signin` | `/auth/sign-in` |
| `/contact/meeting`, `/booking`, `/book-a-call` | `/contact?tab=booking` |
| `/playground`, `/playground/[slug]`, `/projects/experiments/[slug]`, `/portfolio` | `/projects` |
| `/blog`, `/blogs` | `/publications` |
| `/resume` | `/cv` |
| `/publications/drawing-with-two-signals`, `/publications/two-points-one-sensor` | `/publications` |
| Any page with a `guestbook_*` query key | `/guestbook` |
| A page with a trailing slash or any other query | The same page without it |

`/#guestbook` stays on Home and scrolls to the guestbook preview.

Project slugs and publication IDs match exactly. An unknown record returns 404, and a failed read returns 503.

## Discovery

| Path | Content |
|---|---|
| `/sitemap.xml` | The eight main pages, every project and every publication. It lists the main pages alone when Admin is down. |
| `/sitemap-index.xml` | 301 to `/sitemap.xml` |
| `/rss.xml` | Projects and publications. 503 when neither can be read. |
| `/robots.txt` | Allows every crawler, except under `/api/` and `/auth/` |
| `/llms.txt` | A static introduction for AI tools. Update it by hand when facts change. |
| `Accept: text/markdown` | A Markdown version of the main pages and projects |

Pages carry a canonical link, Open Graph tags and JSON-LD that match their content. Descriptions are cut to 160 characters. A project page shares its own cover, every other page shares `assets/share/naufal.jpg`.
