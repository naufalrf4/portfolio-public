# Navigation and focus

> The shipped Astro navigation and lifecycle rules are summarized in [ASTRO_IMPLEMENTATION.md](ASTRO_IMPLEMENTATION.md). This file retains the detailed interaction checklist.

AR-08 sets the navigation for `naufalrf.net`. The [sitemap](SITEMAP.md) owns the route inventory and legacy destinations. The [navigation module](../prototype/archive/features/navigation.js) owns order, active links and More. The [page router](../prototype/archive/app.js) owns history, page focus and cleanup.

## Main navigation

The brass N and `~/nau` wordmark link home. A skip link goes to the main content. One Main landmark serves both layouts. Reorder the existing links at the breakpoint so reading order, keyboard order and visual order agree.

| Layout | Controls in order | Placement |
|---|---|---|
| Desktop | Home, About, Work, Contact, More | Sticky masthead, compact on short laptop displays |
| Mobile | Home, Work, About, Contact, More | Fixed bottom dock with five equal positions |

Use the dock at widths through 700 CSS pixels and on short screens up to 960 pixels wide and 500 pixels tall. Respect the left, right and bottom safe areas. Reserve the dock height beneath the content and scroll a focused field clear of the dock. Keep the guide in the upper corner on compact screens. The dock remains five positions wide while the full conversation is open.

The dock layout starts Home at the name. Hide the introductory location and work status there, including landscape. Keep the location in the footer and availability in Contact. At widths through 354 pixels the visible assistant label shortens to N.A.U. and retains its full accessible name.

Use `aria-current="page"` for an exact match and `aria-current="location"` for the parent of a detail record. Home matches only `/`. About covers its sections, Work covers case studies and Contact covers both channels. Highlight More when one of its destinations is current. Keep open and current states independent.

## More

More is a disclosure button with `aria-expanded` and `aria-controls`. Internal destinations stay in the same tab. External destinations open in a new tab with `rel="noreferrer"`.

| Label | Destination and behavior |
|---|---|
| Publications | `/publications` and its records |
| Guestbook | `/guestbook` |
| Ask N.A.U. | `/chat` |
| Anonymous message | [ngl.naufalrf.net](https://ngl.naufalrf.net/) |
| Link in bio | [links.naufalrf.net](https://links.naufalrf.net/) |
| CV | `/cv` |
| 3D portfolio | [3d.naufalrf.net](https://3d.naufalrf.net/) |

Keep the CV route available from More, About and the quick profile when the profile has a résumé. The footer uses internal links, the independent 3D experience and verified social channels. Exclude generic website records from the social links. The connected reader opens page one with page, zoom, fit and fullscreen controls. The original file comes from `/_read/cv.pdf` only on request. The portable document links to About and explains that live access is needed for the PDF. Do not embed a signed storage address or reconstruct a text CV.

The disclosure opens below the desktop row or above the dock. Reset its scroll position and focus Publications. Tab moves between native controls. Escape and Close menu return focus to More. Outside clicks, focus leaving the disclosure, navigation and layout changes dismiss it. When the layout changes, preserve focus on the rearranged control or return it to More if the open menu contained focus.

## Moving through the archive

- Hide the upper bar on downward scroll and restore it on upward scroll or keyboard focus. Keep More visible while open. Anchor N.A.U. at the lower right on desktop. Center other dialogs on desktop and use bottom drawers at dock sizes. Explicit CV fullscreen fills the viewport. The document reserves room for the header, search strip and dock. The reading mark moves with native document scroll when CSS scroll timelines are supported. On the current page, activating its navigation link or a section link scrolls smoothly unless motion is reduced. Cross-page links and history restoration land immediately. On entry, N.A.U. uses a destination label from the route table and never echoes a query or a slug. Preserve an active conversation when the destination changes.
- Close overlays and abort the old page on navigation. Focus the new main content or the requested target. Restore the saved offset on Back. An anchored disclosure opens before focus and scroll. A change between Contact channels updates the assistant’s opening suggestion without discarding either form.
- On Home, mouse hover shows the natural portrait. Leaving restores amber. Tap, Space and Enter toggle it, and Escape restores the projection. The role arrow advances one recorded designation. Keyboard focus on the control pauses automatic changes. Moving the pointer over a role keeps the rotation running. Opening any dialog, including N.A.U., suspends automatic role and visitor changes. Closing restarts the wait only when that section is visible and the visitor permits motion. The footer and system motion preferences apply to the entire page.
- The primary **Meet Me in 30 Seconds** opens a centered native dialog or a compact bottom sheet. Focus starts on Close. Escape returns to the trigger. The reading pane scrolls independently so About, CV and Contact stay within reach. Show at most three jobs and one education record by descending start date, plus three achievements by the supplied year. Keep both current jobs if both fall within that group. Do not create extra items for missing data.
- **Explore work** opens the full Work archive. **Visit the guestbook** sits one level below both primary actions and goes straight to the notes. The four discipline keys switch the adjacent illustration and list of published skills. The linked discipline opens its matching disclosure in About. This keeps the route to work one click long even though the toolkit precedes projects on the page.
- My journey runs oldest to newest within each selection. Home shows every work record. Only the quick profile limits work to the latest three jobs. My journey opens a verified record on activation and previews on hover or focus. The visitor rail supports touch scrolling, Previous, Next, Pause, Home, End and the arrow keys. The dedicated Guestbook renders all returned entries together. Filtering brings the first match clear of the search controls and reports the matching count. The term stays in the input. Contact has no visitor preview.
- About opens with a two-sided personnel pass. Click, tap, Enter or Space turns the card. Escape returns to its front. `#skills`, `#experience`, `#achievements` and `#services` reach their sections. `#community` selects Community among the five timeline views. `#service-process` and `#service-terms` open their disclosures.
- On Work, browse the featured projects manually. Search titles, categories, summaries and technologies. Show eight matching projects at a time and move focus to the first appended result. Back from a case study restores the search, category, batch size, featured position and scroll offset. Search terms stay out of the URL.
- In a project or award gallery, select a thumbnail, enlarge the image and move with the previous and next buttons or arrow keys. Escape closes the viewer. A case study’s section links work after the detail loads.
- From Publications, open the record first. The publisher link announces its external destination. Related records and a link to the archive remain available.

## Communication Station

[Contact](../prototype/archive/pages/station.js) keeps Send Message and Book a Call mounted as two labelled tab panels. Direct entry, reload, history and confirmed guide navigation resolve to the correct channel. The selected tab alone has `tabindex="0"` and `aria-selected="true"`. Left and Right wrap. Home and End select the first and last tabs. Tab enters the selected panel. Hidden controls leave the tab order.

Switching the channel creates one history entry. Reselecting it creates none. Back and Forward retain the in-memory drafts while Contact stays mounted. Keep visitor details, challenge data and slot IDs out of URLs and history. Leaving Contact or reloading discards drafts. Editing a review restores its fields. Finishing a preview clears only that channel.

The indicator shows the active channel and current step. The profile’s availability lamp describes work availability. The [calendar](../prototype/archive/features/booking.js) reads published slots on activation. An empty calendar offers Write a message and Check again. An outage offers a retry. The visitor selects a date and time in Jakarta time, enters details and reviews the selection. Recheck the slot before finishing. Remove a stale choice, explain the conflict and preserve the details.

P1 labels every receipt as a preview. A message stays local and a booking preview shows the pending state without holding a time. Synthetic calendar data belongs only in the [isolated flow test](../prototype/archive/tests/booking-flow.js).

## N.A.U. and accessibility

The [guide](../prototype/archive/features/assistant.js) opens a modal focused on the question field. Minimize or Escape closes it. Return focus to the launcher and preserve the conversation. The footer controls motion only. Full Chat suppresses the launcher and uses the same conversation. Confirmation can navigate to a form. It cannot submit one.

Check visible focus, 44 × 44 CSS pixel touch targets, portrait and short landscape layouts, zoom, reduced motion and keyboard-only operation. Verify that neither the guide nor the dock obscures essential controls. The [browser checks](../prototype/archive/tests/browser.js) describe the review procedure. See the [compatibility matrix](COMPATIBILITY_MATRIX.md) for integration gates.
