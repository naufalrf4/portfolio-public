# P1 · Playable prototype

> **Historical record.** The review of the retired game prototype, which became the separate `portfolio-3d` repository. [Architecture](ARCHITECTURE.md) describes this site. Links to its screenshots, recordings and results were removed together with those files.

## Decision and scope

The owner selected an additional site at **3d.naufalrf.net**. The existing Public application, domain, routes, infrastructure and pinned revision stay in service. The early reset proposal is retired. The next implementation lives in a separate Astro repository and a single new submodule. The prototype in this checkout stays disposable.

This candidate covers the studio, five additional pilots, thirteen connected stops, the computer interior, route readers, personal portfolio content and explicit audio. Controls and module ownership · [media register](P1_ASSETS.md) · offline build.

## Visual review

| Area | Desktop | Phone |
|---|---|---|
| Studio | Start | Start |
| Work | Cover grid | Project |
| Play | Experiment | Experiment |
| About | About | Skills |
| Contact | Contact | Booking |
| Links and NGL | Links | Anonymous note |
| Guestbook | Guestbook | Sign in |
| Services | Service illustrations | Services |
| Writing | Archive | Article |
| Assistant | Conversation | Chat |
| Recovery | 404 | Session expired |

The recordings cover opening, selection and walking, mobile navigation, desk portal, knot and project focus, pilot rides, roof crossing, street impact and respawn, guestbook, booking and radio. Browser recordings capture the screen. Sound playback has its own test record.

Observed and corrected during review: duplicated or clipped project artwork, illegible social labels, maps with conflicting control focus, two-finger jumps losing their second input, inaccessible cyan text, foreground signs passing through the pilot, oversized desk and reader backgrounds, and an impact starting before street contact. Keyboard focus and the HTML menu remain available independently of WebGL.

## QA and limits

- 133/133 Bun tests including the original seven baseline checks. The same 126 prototype tests passed separately under Node. Tests include all six pilots across 15 roof gaps in each direction, steering misses, inputs at different frame rates and remote continuity.
- Chromium 159 with AMD graphics on Linux. 3,971 browser assertions across 1440×900, 1280×800, 768×1024, 390×844, 360×800, 844×390 and 320×640. Desktop and touch use browser profiles. No physical phone measurement.
- Idle and first trip samples recorded no draws during either idle window. Dynamic resolution, a pixel ceiling and graphics fallback reduce rendering pressure. This sample does not establish a sustained frame rate for other devices.
- Two-player loopback exercises discovery, gesture, power, leave and meet at a new stop. Offline runs verified a local file with no network, Save-Data, simulated WebGL loss, mobile controls and CV download.
- Bundle estimates separate the shell, deferred scene, covers and opt-in audio. Cold mobile source representation is about 719 KiB including 3D, excluding route images and audio. Production requires a new measurement on Astro output.
- Worker and browser journeys use fixtures for identity, Turnstile, RAG actions, booking conflicts, private NGL and approved guestbook entries. Both viewports ran offline with ten privacy checks each. Public GETs were also checked against Admin. No production form, login or booking was submitted.
- The Pages runtime returned the expected results for 16 route, asset, private-file and disabled-write probes. Standalone Wrangler reported a missing parent Astro tsconfig because the baseline has no local install. The preview Worker ran successfully.
- Source, package manifests, public assets and deployment configuration for the existing site match eb9e9c6. The [legacy authentication finding](P0_VERIFICATION.md) is still an independent release constraint. Keep login unavailable on the new site until the upstream callback can avoid sending bearer credentials in URLs.

## Handoff

The playable prototype provided the baseline for the [standalone Astro game](https://github.com/naufalrf4/portfolio-3d) at [3d.naufalrf.net](https://3d.naufalrf.net/). The [release verification](https://github.com/naufalrf4/portfolio-3d/blob/main/docs/VERIFICATION.md) records production checks, simulated transactions and the guestbook sign-in limitation. The original Public source and pin remain unchanged.
