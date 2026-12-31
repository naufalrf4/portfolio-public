# P1 · Playable prototype

## Decision and scope

The owner selected an additional site at **3d.naufalrf.net**. The existing Public application, domain, routes, infrastructure and pinned revision stay in service. The early reset proposal is retired. The next implementation lives in a separate Astro repository and a single new submodule. The prototype in this checkout stays disposable.

This candidate covers the studio, five additional pilots, thirteen connected stops, the computer interior, route readers, personal portfolio content and explicit audio. [Controls and module ownership](../prototype/README.md) · [media register](P1_ASSETS.md) · [offline build](p1/nauatdev.html).

## Visual review

| Area | Desktop | Phone |
|---|---|---|
| Studio | [Start](p1/home-1440.png) | [Start](p1/home-390.png) |
| Work | [Cover grid](p1/grid-1440.png) | [Project](p1/projects-monevhub-390.png) |
| Play | [Experiment](p1/playground-1440.png) | [Experiment](p1/playground-390.png) |
| About | [About](p1/about-1440.png) | [Skills](p1/about-390.png) |
| Contact | [Contact](p1/contact-1440.png) | [Booking](p1/contact-meeting-390.png) |
| Links and NGL | [Links](p1/links-1440.png) | [Anonymous note](p1/ngl-390.png) |
| Guestbook | [Guestbook](p1/guestbook-1440.png) | [Sign in](p1/auth-sign-in-390.png) |
| Services | [Service illustrations](p1/services-1440.png) | [Services](p1/services-390.png) |
| Writing | [Archive](p1/publications-1440.png) | [Article](p1/publications-ink-knot-390.png) |
| Assistant | [Conversation](p1/chat-1440.png) | [Chat](p1/chat-390.png) |
| Recovery | [404](p1/404-1440.png) | [Session expired](p1/auth-error-390.png) |

The recordings cover [opening, selection and walking](p1/tour.mp4), [mobile navigation](p1/mobile.mp4), [desk portal, knot and project focus](p1/interaction.mp4), [pilot rides](p1/vehicles.mp4), [roof crossing](p1/jump.mp4), [street impact and respawn](p1/fall.mp4), [guestbook](p1/guestbook.mp4), [booking](p1/appointments.mp4) and [radio](p1/radio.mp4). Browser recordings capture the screen. Sound playback has its own [test record](p1/audio.json).

Observed and corrected during review: duplicated or clipped project artwork, illegible social labels, maps with conflicting control focus, two-finger jumps losing their second input, inaccessible cyan text, foreground signs passing through the pilot, oversized desk and reader backgrounds, and an impact starting before street contact. Keyboard focus and the HTML menu remain available independently of WebGL.

## QA and limits

- 133/133 Bun tests including the original seven baseline checks. The same 126 prototype tests passed separately under Node. Tests include all six pilots across 15 roof gaps in each direction, steering misses, inputs at different frame rates and remote continuity.
- Chromium 159 with AMD graphics on Linux. [3,971 browser assertions](p1/checks.json) across 1440×900, 1280×800, 768×1024, 390×844, 360×800, 844×390 and 320×640. Desktop and touch use browser profiles. No physical phone measurement.
- [Idle and first trip samples](p1/motion.json) recorded no draws during either idle window. Dynamic resolution, a pixel ceiling and graphics fallback reduce rendering pressure. This sample does not establish a sustained frame rate for other devices.
- [Two-player loopback](p1/multiplayer.json) exercises discovery, gesture, power, leave and meet at a new stop. [Offline runs](p1/offline.json) verified a local file with no network, Save-Data, simulated WebGL loss, mobile controls and CV download.
- [Bundle estimates](p1/sizes.json) separate the shell, deferred scene, covers and opt-in audio. Cold mobile source representation is about 719 KiB including 3D, excluding route images and audio. Production requires a new measurement on Astro output.
- [Worker and browser journeys](p1/journeys.json) use fixtures for identity, Turnstile, RAG actions, booking conflicts, private NGL and approved guestbook entries. Both viewports ran offline with ten privacy checks each. Public GETs were also checked against Admin. No production form, login or booking was submitted.
- The Pages runtime returned the expected results for 16 route, asset, private-file and disabled-write probes. Standalone Wrangler reported a missing parent Astro tsconfig because the baseline has no local install. The preview Worker ran successfully.
- Source, package manifests, public assets and deployment configuration for the existing site match eb9e9c6. The [legacy authentication finding](P0_VERIFICATION.md) is still an independent release constraint. Keep login unavailable on the new site until the upstream callback can avoid sending bearer credentials in URLs.

## Handoff

The playable prototype provided the baseline for the [standalone Astro game](https://github.com/naufalrf4/portfolio-3d) at [3d.naufalrf.net](https://3d.naufalrf.net/). The [release verification](https://github.com/naufalrf4/portfolio-3d/blob/main/docs/VERIFICATION.md) records production checks, simulated transactions and the guestbook sign-in limitation. The original Public source and pin remain unchanged.
