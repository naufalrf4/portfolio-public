# Motion registry

Motion is CSS in `src/styles/`, mostly `motion.css` and `site-overrides.css`. The route cover uses script animations in `BaseLayout.astro`. The standard curve is `--snap`, `cubic-bezier(0.22, 0.7, 0.3, 1)`. Scrolling is always native.

| Trigger | What moves | Timing |
|---|---|---|
| First page of a visit | A green opening screen with N.A.U. and the page name, then the page settles | Closes after 0.92 s, gone by 1.74 s |
| Link to another page | A green cover with N.A.U. and the destination name. The launcher flies to the centre and back. | 1.25 s. Waits at 0.75 s until the new page is in place, and gives up after 5 s. |
| Section enters the screen | Rises 18px and fades in, once | 0.6 s |
| Home on arrival | Portrait scan, then text and buttons | 0.82 s and 0.54 s |
| Professional role | An amber edge wipes to the next role | Every 3.65 s, 0.56 s wipe. Stops when off screen, hidden, or while its button has keyboard focus. |
| Portrait | Amber to natural on hover, tap or key | 0.38 s |
| Identity card | Turns over | 0.76 s |
| Journey | Category change retunes the records | About 0.25 to 0.5 s |
| Tabs and panels | The new panel settles | 0.42 s |
| Dialogs | Rise and fade. On phones they slide up from the bottom. | 0.26 to 0.37 s |
| N.A.U. | Hovers, blinks and changes pose | Continuous, slow |
| Header | Hides on scrolling down, returns on scrolling up | 0.24 s |
| Reading line | Follows the scroll position | None |

## Rules

- Content never depends on an animation to become readable. The reveal has a scroll fallback, and a `noscript` style shows everything.
- A reveal plays once. Scrolling back does not repeat it.
- The cover lifts only after the swap. If the page stalls, it lifts anyway and a notice says the page is still loading.
- `prefers-reduced-motion: reduce` removes every animation and transition and the route cover. The next role then changes only on request.
- There is no carousel that moves by itself, no scripted scrolling and no render loop.
- Animate `opacity`, `translate`, `transform` or `clip-path`. Put new motion inside a `prefers-reduced-motion: no-preference` block.
- Add a `.arrive` rule only for an element that has `data-reveal`. The class is added to nothing else.
