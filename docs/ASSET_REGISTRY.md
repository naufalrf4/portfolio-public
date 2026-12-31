# Public archive asset registry

All paths refer to [the isolated source](../prototype/archive/). These are P1 review assets. No production source, deployment or CDN change is represented here. Measurements below describe the current AR-08 source files. See the [guide sheet](archive-evidence/ar08/guide.html), [illustration atlas](archive-evidence/ar08/illustrations.html) and [motion register](MOTION_REGISTRY.md).

## Original artwork

| Asset | Provenance and editable source | Presentation and fallback |
|---|---|---|
| N.A.U. | [Pixel portrait](../prototype/archive/assets/guide/guide.js), [turnaround](../prototype/archive/assets/guide/turnaround.js), [motion](../prototype/archive/assets/guide/guide.css) and [pose plan](../prototype/archive/assets/guide/proof/README.md). Adapted from the owner’s fourth uploaded device reference showing Miss Minutes. | Eleven states. Module and CSS total 8,571 raw bytes and 2,861 gzip bytes. No captured frame embedded. Local study only. Publication rights remain unverified. |
| Nine instrument plates | Original editable drawings in the [illustration inventory](../prototype/archive/assets/art/README.md). TerminalConsole, CircuitAssembly, NetworkRelay, IntelligenceCore, ArchiveCabinet, Chronometer, CommunicationRelay, BookingRelay and VisitorLedger. | Transparent 480 × 320 viewBoxes. Total 73,409 raw bytes and 15,506 individually gzipped bytes. Separate SVG images keep fragment IDs isolated. These are static editorial drawings with adjacent text. |
| Three architectural spreads | Original editable [Concourse](../prototype/archive/assets/architecture/Concourse.svg), [Stacks](../prototype/archive/assets/architecture/Stacks.svg) and [PatchBay](../prototype/archive/assets/architecture/PatchBay.svg). [Composition notes](../prototype/archive/assets/architecture/README.md) document the intended overlays and crops. | Total 35,580 raw bytes and 10,558 individually gzipped bytes. Vector gradients, repeated shapes and clipping create depth. No filters, raster textures or frame loops. Text and foreground subjects remain separate HTML layers. |
| Projection | [Original brass projector](../prototype/archive/assets/profile/Projector.svg) with a 420 × 400 viewBox and a fixed deck. [Projection styles](../prototype/archive/styles/identity.css) register the two photo layers. | The source photograph is unchanged. Both treatments use the same foreground matte. The image spans 113% of its housing, down from 144% in the concept. |
| Archive mark and paper | Original [brass N](../prototype/archive/assets/mark.svg) from the personnel pass, [tiled grain](../prototype/archive/assets/grain.svg) and page geometry. | The wordmark and tab icon share one vector. A dark backing keeps the N legible on a light tab. Essential information remains readable without decorative texture. |
| Navigation symbols | The anonymous destination in More uses a local mask symbol in [icons.js](../prototype/archive/assets/icons.js). [anonymous.svg](../prototype/archive/assets/social/anonymous.svg) remains in the atlas inventory. | Visible link labels provide the accessible names. |
| Journal covers and postmark | Five original editorial prints and a seal in the [instrument inventory](../prototype/archive/assets/art/README.md). | 15,585 raw bytes and 6,273 gzip bytes. The illustrations interpret subjects and never replace supplied research or project evidence. |

CommunicationRelay is now a mechanical message teletype. The brass platen, raised paper, typebar basket and orange keys distinguish messages from BookingRelay's telephone and time dial. The atmospheric spaces are original architectural compositions, without movie frames, exact props, characters or film marks.

| Architecture file | ViewBox | Raw bytes | Gzip bytes |
|---|---|---:|---:|
| Concourse.svg | 1600 × 860 | 13,562 | 3,972 |
| Stacks.svg | 1600 × 600 | 12,693 | 3,834 |
| PatchBay.svg | 1600 × 840 | 9,325 | 2,752 |

PatchBay preserves a calm upper-left field, faint lower-left copper paths and a sage instrument wall behind the console. Its `preserveAspectRatio="none"` supports a CSS-filled background surface. This is an intentional background treatment rather than the scaling rule for standalone instrument plates.

## Existing portfolio media

The owner's existing public Admin entries and [P0 public media manifest](archive-evidence/p0/media.json) record each image URL, local derivative and byte count. The original inventory recorded 81 WebP derivatives. AR-05 excludes one organization and its artwork. The current collection has 80 files totaling 3,064,528 bytes, comprising 62 project boards, eight organization logos and ten award photos. Retain original portfolio context and attribution. Organization marks remain the property of their respective owners. No independent relicensing is asserted.

The P0 packet excludes visitor identities, signed query links, private objects, external blog covers and PDFs. The connected preview loads public avatar thumbnails and current CV pages on demand. None of those resources are part of the offline archive. Captures of the live UI are kept in the owner's media export.

The [personal portrait](../prototype/archive/assets/profile/portrait.webp) is the owner's existing About portrait, copied without modification from the public 3D asset at revision b9ac304. Its [origin record](../../3d-astro/docs/ASSETS.md) remains authoritative. It is a 1024 × 1024 WebP of 33,346 bytes, SHA-256 `b5ef1430f8ee7db56203b593474025b6448745b217b83290c8e96d7b3147b1b1`. The current archive uses a local copy, with no shared runtime dependency or modification to the separate game.

## Fonts

| Font | Source and license | Local delivery |
|---|---|---|
| Archivo | [Google Fonts family](https://fonts.google.com/specimen/Archivo), original [Latin variable download](https://fonts.gstatic.com/s/archivo/v25/k3kQo8UDI-1M0wlSfdnoLg.woff2) and preserved [OFL](../prototype/archive/assets/fonts/archivo-OFL.txt). | [archivo.woff2](../prototype/archive/assets/fonts/archivo.woff2), 90,104 bytes. |
| JetBrains Mono | Copied from Public's existing local font. Preserved [OFL](../prototype/archive/assets/fonts/jetbrainsmono-OFL.txt). | [jetbrains.woff2](../prototype/archive/assets/fonts/jetbrains.woff2), 31,432 bytes. |
| Fraunces | Latin variable font from [@fontsource-variable/fraunces 6.0.2](https://www.npmjs.com/package/@fontsource-variable/fraunces/v/6.0.2). The [local OFL](../prototype/archive/assets/fonts/fraunces-OFL.txt) comes from the [Google Fonts license record](https://github.com/google/fonts/blob/main/ofl/fraunces/OFL.txt), credited to the Fraunces Project Authors. | [fraunces.woff2](../prototype/archive/assets/fonts/fraunces.woff2), 70,104 bytes. |

The three WOFF2 files total 191,640 bytes. They are local review assets. The browser does not need a third-party font request. System serif, sans-serif and monospace fallbacks remain available. Source URLs record provenance and are not runtime dependencies.

## Utility and destination marks

Selected local Lucide 0.575.0 path data retains its [license](../prototype/archive/assets/LUCIDE-LICENSE.txt). Ordinary utility controls retain text or accessible labels. The Google sign-in identifier reuses the GoogleLogo drawing from the [deployed Public component](https://github.com/naufalrf4/portfolio-public/blob/9abcb74/src/components/shared/GoogleLogo.tsx) solely to identify that provider. The prototype sign-in flow does not contact Google.

The [GitHub](../prototype/archive/assets/social/github.svg), [LinkedIn](../prototype/archive/assets/social/linkedin.svg) and [Instagram](../prototype/archive/assets/social/instagram.svg) drawings come from [@fortawesome/fontawesome-free 6.7.2](https://www.npmjs.com/package/@fortawesome/fontawesome-free/v/6.7.2), by Fonticons, Inc. These SVG icons fall under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with attribution and the complete upstream terms preserved in the separate [Font Awesome license](../prototype/archive/assets/social/fontawesome-LICENSE.txt). The three local SVG files total 3,523 bytes. Their site presentation uses local SVG wrappers and colors. The brand names and marks identify external destinations and remain their owners' trademarks.

The profile’s website type is excluded from visible connections and the Person graph. The corresponding project link also stays hidden if it repeats an excluded address. Keep the real CMS projects. The navigation supplies only the requested standalone destinations.

### Reversible personnel pass

[PassFace.svg](../prototype/archive/assets/art/PassFace.svg) and [PassTree.svg](../prototype/archive/assets/art/PassTree.svg) are original 320 × 512 vector plates, drawn for this project. The front leaves the portrait and text to the browser. The reverse connects a central rosette to a set of etched traces and a contact edge. The metal layers, pointer light and side edges live in [personnel.css](../prototype/archive/styles/personnel.css). Inspect both drawings in the [illustration atlas](archive-evidence/ar08/illustrations.html). The supplied reference photographs remain outside the package.

## Integrity measurements

These SHA-256 digests identify the current source bytes. Gzip figures use Python gzip at level 9 with a zero timestamp and exclude HTTP headers. Separately compressed totals do not establish a production transfer budget.

| File | SHA-256 |
|---|---|
| assets/guide/guide.js | `0da51b507f26eb430b7ad221e0a92f820c43ade79fdc10c368271a4dd9b44cd4` |
| assets/guide/guide.css | `7a10f1fd7c248ab974e47c676bbf9dedc648673c0895132b52fe0d967c184423` |
| assets/profile/portrait.webp | `b5ef1430f8ee7db56203b593474025b6448745b217b83290c8e96d7b3147b1b1` |
| assets/fonts/fraunces.woff2 | `3b28c4757f90687434f2905e28807135b98a1555e8641cbeb13be0badf54b8f5` |
| assets/fonts/fraunces-OFL.txt | `bdf4c22802eaf804f998195871c6b8938aac2ac14b2d78a8bd66a6f1eced833b` |
| assets/architecture/Concourse.svg | `5f29ea3196bbaba42a00d761efedbe7f0b54beed6895644f728a6cb746f5dbc8` |
| assets/architecture/Stacks.svg | `4562c336de55ddaae7ee20251885652115b64d1eee3a65852beafd1c53258547` |
| assets/architecture/PatchBay.svg | `70d927be389103af955c0c25f28b7879b14963f2ccdb725c9594295416055eaa` |

## Verification and deferred 3D

The [current file inventory](archive-evidence/ar08/files.json) records byte counts and digests. The offline check decodes embedded images. Preserve the earlier character evidence as historical material.

P4 remains gated. Current static architecture and vector portraits are not runtime 3D assets. No production GLB, KTX2 texture set, projector, character rig or shader is declared complete. Before promoting any approved subject to Three.js, review silhouette, draw calls, compressed transfer, fallback and reduced-motion behavior. Keep editable sources, optimized exports, textures, preview and motion documentation together. Compare Meshopt or Draco decoder costs against actual geometry savings, and use KTX2 only where the texture budget justifies it.
