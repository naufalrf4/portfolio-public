# Component registry

The shipped components and the rule each one must keep. Read the file for its props.

## Shell

| File | Rule |
|---|---|
| `src/layouts/BaseLayout.astro` | Loads every stylesheet in a fixed order, writes metadata and structured data, and owns the opening screen, route cover, reveals, clock and More menu. |
| `src/layouts/PageLayout.astro` | What pages import. Passes its props to `BaseLayout`. |
| `src/components/layout/Navbar.astro` | The five main links, the More destinations, the clock and the sound button. |
| `src/components/layout/Footer.astro` | Links and verified social channels. |
| `src/components/ServiceNotice.astro` | Body of the 500 and 503 pages. Works without Admin data and without scripts. |
| `src/components/MissingRecord.astro` | Body of the 404 page and of unknown projects and publications. |

## Shared pieces

| File | Rule |
|---|---|
| `Signal.astro` | Numbered label above a section heading. Keep the numbers in order when a section is added. |
| `Link.astro` | Text link with an icon. Opens other sites in a new tab and says so to screen readers. |
| `Icon.astro` | Inline icon from `src/assets/icons.ts`. Fails the render on an unknown name. |
| `Art.astro` | Decorative SVG from `public/assets/art/`. Always with an empty `alt`. |
| `Unavailable.astro` | Message for an empty or failed section. Pass `failed` only after a failed read. |
| `Prose.astro` | Renders escaped Markdown or plain text from the CMS. |
| `SocialLinks.astro` | Shows only GitHub, LinkedIn, Instagram and email addresses that pass the checks in `src/lib/social-links.ts`. |
| `Turnstile.astro` | Placeholder for the security check. `src/lib/turnstile.ts` controls it. |
| `PortraitProjector.astro` | The Home portrait with its amber and natural versions. |
| `Guide.astro` | The N.A.U. drawing. `data-state` selects the pose. |

## Assistant

| File | Rule |
|---|---|
| `Companion.astro` | The launcher. It persists across navigation, so it is bound once. |
| `Assistant.astro` | The dialog. Each page renders its own, and the conversation moves into it. |
| `src/features/assistant/index.ts` | Conversation, pending actions and failure messages. |
| `src/features/assistant/protocol.ts` | Checks every reply and every link before it is shown. |
| `src/features/assistant/proxy.ts` | Server side: limits, time limits and error codes. |

## Features

| Area | Files | Rule |
|---|---|---|
| Home | `features/home/HomePage.astro` | Every section shows its own message when its data is empty or failed. |
| About | `features/about/AboutPage.astro` | Journey records and achievements open in dialogs with the full text. |
| Work | `features/work/` | The detail page shows only what the project record contains. |
| Publications | `features/publications/` | The source link appears only while the original host works. |
| Contact | `features/contact/` | Both forms stay mounted while the visitor switches tabs. `review.ts` holds the shared review and send step. |
| Guestbook | `features/guestbook/` | `Note.astro` also serves as the template for notes added in the browser. |

`src/lib/page-interactions.ts` binds tabs, filters, galleries and dialogs after each navigation. An element is marked when bound, so a second call does nothing.

See also the [asset registry](ASSET_REGISTRY.md), the [motion registry](MOTION_REGISTRY.md) and the [API contracts](API_CONTRACTS.md).
