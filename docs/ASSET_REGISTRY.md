# Asset registry

Where the files in `public/` come from and what they are for. Nothing is loaded from a third party except Turnstile on the forms and visitor photos from Google.

## Drawings

| Files | Source | Notes |
|---|---|---|
| `assets/art/*.svg` | Original drawings for this site | Nine instrument plates, five publication covers, a postmark and both faces of the identity card. Decorative, with text beside them. |
| `assets/architecture/*.svg` | Original drawings for this site | `Concourse` behind Home, `Stacks` behind Publications, `PatchBay` behind Contact. |
| `assets/profile/Projector.svg`, `assets/mark.svg`, `assets/grain.svg` | Original drawings for this site | Projector on Home, the brass N and the paper texture. |
| `src/components/Guide.astro` | N.A.U., adapted from a device reference the owner supplied that shows Miss Minutes | **Publication rights have not been verified.** The owner has to decide whether it may stay. |
| `src/assets/icons.ts` | Lucide 0.575.0, [licence](../public/assets/LUCIDE-LICENSE.txt), plus a few marks drawn for this site | Remove an icon when nothing uses it. |
| `assets/social/*.svg` | Font Awesome Free 6.7.2 brands, CC BY 4.0, [licence](../public/assets/social/fontawesome-LICENSE.txt) | They identify external links. The marks belong to their owners. |
| Google mark in `GoogleLink.astro` | Google | Identifies the sign-in provider only. |

## Photos

| Files | Source | Notes |
|---|---|---|
| `assets/profile/portrait.webp` | The owner's portrait, 1024 by 1024, SHA-256 `b5ef1430f8ee7db56203b593474025b6448745b217b83290c8e96d7b3147b1b1` | Home, the About card, the quick profile and the Person record for search engines. Its cut-out must be checked again if the photo changes. |
| `media/*.webp` | The owner's public Admin media, converted to WebP | 80 files, about 3 MB: project boards, organization logos and award photos. `src/content/images.json` maps each Admin address to its file. Logos belong to their organizations. |
| `assets/share/naufal.jpg` | The Home hero at 1200 by 630 with the full name, role and address | Default share image. Render it again when the hero or the role changes. |
| `media/share/*.jpg` | Project covers from `media/`, cropped to 1200 by 630 | One per project, listed in `src/content/share-images.json`. A project without one shares its WebP cover. To add one: `magick public/media/NAME.webp -resize 1200x630^ -gravity north -extent 1200x630 -strip -quality 82 public/media/share/NAME.jpg`, then add NAME to the list. |

## Fonts

| File | Licence |
|---|---|
| `archivo.woff2` (Google Fonts, Latin variable) | [OFL](../public/assets/fonts/archivo-OFL.txt) |
| `fraunces.woff2` (@fontsource-variable/fraunces 6.0.2) | [OFL](../public/assets/fonts/fraunces-OFL.txt) |
| `jetbrains.woff2` (JetBrains Mono) | [OFL](../public/assets/fonts/jetbrainsmono-OFL.txt) |

## Sound

`assets/sound/*.mp3` holds six short interface sounds. Their origin and licence are not recorded in this repository. Add them here when known.

## Files used from outside this site

| File | Used by |
|---|---|
| `logo-email.png` | Email templates in Admin. Do not rename or remove. |
| `og-image.png` | Nothing in the repositories since the redesign. Old shared links may still load it, so the owner decides when to delete it. |
| `llms.txt`, `sw.js`, `favicon.ico`, `apple-touch-icon.png` | Requested by clients at fixed addresses. `sw.js` only removes the service worker of the previous site. |

Keep private files out of `public/`: the CV, visitor photos and signed links are always fetched when needed.
