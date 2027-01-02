# Design

The public portfolio looks like a mid-century engineering archive: warm paper, dark green equipment, brass edges and an amber projector. It is one light theme. There is no dark mode and no WebGL. The playable 3D portfolio has its own design in its own repository.

The values below come from `src/styles/foundation.css`. That file wins if this page disagrees.

## Colour

| Token | Value | Use |
|---|---|---|
| `--paper` | `#f5eddc` | Page background and text on dark areas |
| `--cream` | `#fff9ed` | Text on dark buttons, raised paper |
| `--tan` | `#e9e1ce` | Hover on light controls |
| `--ink` | `#202821` | Headings, default buttons, dark sections (`.night`) |
| `--type` | `#394039` | Body text |
| `--dim` | `#595d50` | Captions and metadata |
| `--rule` | `#b8b3a1` | Lines between regions |
| `--slate` | `#162b28` | Deep green equipment surfaces |
| `--teal` | `#275c54` | Focus ring, status, button hover |
| `--brass`, `--gilt` | `#ae743f`, `#efba75` | Metal edges, labels on dark areas |
| `--amber` | `#ffd578` | Focus ring and hover on dark areas |
| `--orange`, `--rust` | `#d64a1a`, `#ae350e` | The full stop after a heading, link hover, section labels |
| `--transition-green` | `#122b25` | Opening screen and route cover |

Keep orange for emphasis. Text needs a contrast of 4.5 to 1, or 3 to 1 for large text.

## Type

All fonts are local files in `public/assets/fonts/`.

| Token | Font | Use |
|---|---|---|
| `--serif` | Fraunces | Names, page titles and section headings |
| `--display` | Archivo | Body text, buttons and small headings |
| `--mono` | JetBrains Mono | Labels, dates, counts and metadata |

Headings use tight tracking (`--headline-spacing`, -0.039em). Mono labels are small and uppercase.

## Layout

- `.wrap` is the content column: at most `--max` (1280px) wide, with `--pad` on each side.
- `.region` is a page section with `--section` above and below and a thin rule on top.
- `.night` turns a section or panel dark. `Signal.astro` prints the numbered label above a section heading.
- Each page has its own main shape: a projector on Home, an identity card on About, a slide rail on Work, a switchboard on Contact, a ledger on Guestbook, shelves on Publications, a document tray on CV.
- At 700px and below, and on short screens up to 960px wide and 500px tall, the navigation becomes a fixed bottom dock with five items and N.A.U. moves into the top bar.

## Components

- `.btn` is the main action. `.btn.highlight` is the orange call to action, `.btn.outline` the quiet one and `.line-link` a text action with an icon. Every control is at least 44 by 44 pixels.
- `.switch` holds filter and tab buttons.
- Illustrations are original SVG files placed with `Art.astro`. Icons come from `src/assets/icons.ts` through `Icon.astro`. See the [asset registry](docs/ASSET_REGISTRY.md).
- N.A.U. is a pixel-drawn clock character (`Guide.astro`) whose pose follows `data-state`.
- `Unavailable.astro` marks a section that is empty or failed to load. `ServiceNotice.astro` is the full-page version for 500 and 503.

## Motion

Motion is CSS with the curve `--snap`, plus script animations for the route cover. Sections settle once when they scroll into view. Nothing waits for an animation, and `prefers-reduced-motion` removes them all. See the [motion registry](docs/MOTION_REGISTRY.md).

## Writing

Use short, plain English in Naufal's voice. A failure message says what happened and what to do next. Never print a result the site cannot prove.
