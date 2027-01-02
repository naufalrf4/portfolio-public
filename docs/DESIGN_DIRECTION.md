# nauatdev · Archive reception

> **Historical record.** The design proposal for the prototype. [DESIGN.md](../DESIGN.md) describes the design that shipped. Links to `archive-evidence/` and `prototype/archive/` open only on the owner’s machine, because those folders are not in Git.

AR-08 is a proposal for the main portfolio, awaiting owner review. Start with the [interactive candidate](archive-evidence/ar08/nauatdev.html), [illustration atlas](archive-evidence/ar08/illustrations.html) and [character study](archive-evidence/ar08/guide.html).

## What the visitor should see

The first line reads **Hi, I'm Naufal.** A ceiling light meets the amber beam from a brass desktop projector. The frame shows Naufal’s shoulders and more of the jacket. The empty space to the left holds his introduction. The role line reads the public profile. Time-pressed visitors can open a short résumé, jump straight to Work or read the Guestbook. A compact interactive workbench connects the introduction to the first real screenshots.

The [reference study](archive-evidence/p0/references.md) informed construction, lighting and pacing. The shelves, optics, registration symbol, cabinet walls, print covers and instruments are original drawings. The pass and display devices use the owner’s five references for their material, edge and hinge details. The pixel clock is specifically a study of the character in the supplied fourth device image. Keep it local pending a publication decision. See the [asset register](ASSET_REGISTRY.md).

## Materials and typography

- Fraunces gives the name, archive titles and reading room a soft, high-contrast serif. Archivo handles captions, controls, project summaries and body copy. JetBrains Mono marks time, origin and numeric indexes.
- Use the [local tokens](../prototype/archive/styles/foundation.css). Ink #202821 on #f5eddc paper belongs to long reading. Deep teal #162b28 grounds the header and instrument cases. Copper edges, muted olive panels and #ffd578 light separate surface, controls and projection. Reserve orange for deliberate route and action emphasis.
- Draw the joins. Add a seam where the cabinet changes material, a register mark where a photograph aligns and a line where two records connect. Keep shadows tight on paper, deeper under equipment. A translucent tile gives the paper its grain. Keeping it on the background avoids a full-screen blend over the photos and moving parts.
- Register two treatments of one owner-supplied portrait against the same mask. Keep bright teeth and the shirt opaque. Mouse entry reveals natural color and departure restores amber. Tap, Enter and Space toggle. The separate 30-second profile opens on request.
- The compact wordmark is `~/nau`. The brass N uses the initial from the personnel pass inside two open, bevelled rails. Use the same artwork for the masthead, footer, loading fallback and favicon. The About serial is an editorial index based on initials. It conveys no external identity verification.
- On phones, start directly with the name and rotating role. Leave work availability in Contact and the location in the footer. The roomier desktop introduction also includes both above the name.

## Composition by destination

| Area | Visual decision | Visitor task |
|---|---|---|
| Reception | Wide charcoal concourse, overhead light and brass projector. On phones the photograph sits between the role and biography. | Meet Naufal, open a short résumé, explore Work or read visitor notes. |
| Engineering toolkit | Four physical keys operate a single green display. A warm metal faceplate connects the atrium and the paper below. | Switch disciplines, read actual tool names and open a matching disclosure in About. |
| Selected work | A large image with two smaller supporting records. A moving shutter uncovers each real screenshot once. | Compare interfaces and enter a case study. |
| My journey | A brass instrument sits against fluted olive panels. A central line connects real experience records. The narrow layout turns vertical. | Preview on focus or hover. Open a milestone for the full published record. |
| Latest publications | A wooden ledge holds three bound issues with individually illustrated covers. | Identify the subject, date and publisher before opening a summary. |
| Guestbook preview | An open illustrated ledger beside pinned, clipped and ruled visitor notes on green paneling. | Read up to nine public entries. Pause or advance the rail and open an individual note or the full ledger. |
| Communication Station | Brass arcs cross a deep green panel between the ledger and the darker footer. | Open a message or a call directly. |
| Work | Oxide-orange wall and dark wide slide holder. The catalogue below pairs two larger screenshots above a three-column image gallery. | Change flagship, search, filter and load more. |
| Project detail | Documentary gallery, labeled in-page index, editorial narrative and related work. | Inspect technical evidence. Only draw a flow where the source supports it. |
| About | Engraved copper and black pass on a fluted wall. One side carries the real amber portrait. A branching circuit and contacts occupy the other. | Turn the pass, compare the five record groups, inspect a photographic award reel and switch between Products, Automation and Teaching. |
| Publications | Archive stacks recede towards a reading light. A shaded title field gives way to a featured volume and paired shelves of earlier covers. | Read the supplied summary, then follow the original publication. |
| Contact | Sage cabinets support a two-channel switchboard. The illustration swaps a paper teleprinter for a telephone. Four wired connections lead to the question file. | Understand the selected channel and schedule without losing a message draft. |
| Guestbook | A bound ledger faces a clipped entry slip. A search field follows the visitor above the notes on taller screens. | Search all returned messages in place, open a complete note or try local sign-in. |
| Ask N.A.U. | The pixel clock study projects over a fine amber grid inside a brass and charcoal enclosure. The paper transcript remains separate. | Ask about verified records and confirm any navigation before leaving. |
| CV | The PDF occupies a dark adjustable document tray. | Change page or zoom, fit the width, use fullscreen or request the original PDF. |

## Small screens and motion

Use a fixed five-place bottom row with real labels and device insets. The guide moves into the top bar. More and the conversation have their own scrollable content. Keep category filters, date choices and movement controls accessible by touch. Preserve identical reading order where the visual order changes, except for the specified navigation reorder, which changes the DOM to preserve keyboard sequence.

Use the loading illustration only while fetching data. Name the destination and let the guide settle beside the page. The navigation remains visible throughout the read. An individual cover, monitor or project image starts its animation when the component enters view. A short role scan reserves enough space for all designations. The footer pauses motion globally. See [timing](MOTION_REGISTRY.md), [responsive behavior](NAVIGATION.md) and [review evidence](AR08_REVIEW.md).
