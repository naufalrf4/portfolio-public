# P1 asset register

> **Historical record.** Assets of the retired game prototype, which became the separate `portfolio-3d` repository. The [asset registry](ASSET_REGISTRY.md) covers this site. The `prototype/` paths below are no longer in this repository.

All runtime assets are local to `prototype/assets/`. The standalone export embeds equivalent data. No CDN, live CMS, third-party player or remote font is required at runtime.

| Material | Provenance | Use |
|---|---|---|
| avatar.webp, face.webp | Owner’s existing nauatdev Avatar collection, nauatdev-avatar-pp.png | 512 px profile and 400 px portrait crop for the face shader. Also on the CRT, About and the mural. No new likeness generated. |
| studio.webp, studio-touch.webp | Captures from this prototype with overlays hidden | Desktop and portrait loading posters and WebGL fallback |
| work/*.webp | [Owner’s public archive](https://naufalrf.net/projects), 25 existing project covers from assets.naufalrf.net | WebP derivatives displayed on featured work and individual entries. Sourced on 2026-12-28. Mapping lists every slug and source. |
| rooftop.hdr | Greg Zaal, [Rooftop Night](https://polyhaven.com/a/rooftop_night), [CC0](https://polyhaven.com/license) | 256 × 128 environment lighting for full graphics |
| asphalt.webp, asphalt-normal.webp, asphalt-rough.webp | Dimitrios Savva, [Clean Asphalt](https://polyhaven.com/a/clean_asphalt), [CC0](https://polyhaven.com/license) | 512 px albedo, OpenGL normal and roughness inputs to the roof material. Compact scenes use generated plates. |
| display.ttf | [Barlow Condensed Black Italic](https://github.com/google/fonts/tree/main/ofl/barlowcondensed), SIL Open Font License | Display lettering. See OFL.txt. |
| three.core.min.js, three.module.min.js, addons.js | [Three.js](https://github.com/mrdoob/three.js/tree/r185), installed snapshot 0.185.1 from the isolated baseline | MIT. License. The add-on bundle contains HDRLoader, RoundedBoxGeometry, Reflector and UnrealBloomPass with one shared Three module. |
| pilots.webp | Six portraits of the original character rigs rendered in this project | Picker, introductions and offline guestbook guides |
| night-shift.mp3 | Original instrumental generated with ElevenLabs Music v2.5 for this project | 32-second loop with a two-second crossfade, manual playback, mute and volume |
| sounds/*.mp3 | Four English guide cues with ElevenLabs Laura v4 and eight one-shot effects with ElevenLabs Text to Sound v3 | Optional. Files requested on first use after consent. No voice cloning, no franchise music or dialogue. |

The [Sony Pictures Imageworks craft notes](https://dev.imageworks.com/node/1371) informed the use of stepped movement, drawn edges, print offsets and short impact frames. The city, room, character rig, tools, circuitry, effects and camera paths are authored in this repository. No movie frame, franchise character model or game asset was downloaded.

The Work snapshot preserves 20 Web, three Hardware and two Desktop entries. AI, Infra and Creative are overlapping editorial filters. Descriptions are concise paraphrases and the displayed technology lists are a selection from the archive. Three examples include additional context checked against [Digistar Club](https://naufalrf.net/projects/digistar-club), [MonevHub](https://naufalrf.net/projects/monevhub) and [Digicamp by AIRA](https://naufalrf.net/projects/aira-camp). Only verified demo links are included. The production rebuild still needs the Admin adapter.
