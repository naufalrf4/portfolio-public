# Navigation and focus

How visitors move through the shipped site. The [sitemap](SITEMAP.md) lists the routes.

## Main navigation

| Layout | Order | Placement |
|---|---|---|
| Wide screens | Home, About, Work, Contact, More | Bar at the top. It hides while scrolling down and returns on scrolling up. |
| Phones and short screens | Home, Work, About, Contact, More | Fixed dock at the bottom |

The dock appears at 700px and below, and on screens up to 960px wide and 500px tall. There, N.A.U. and the sound button sit in the top bar. A skip link leads to the main content. The current main item has `aria-current="page"`, and Work stays marked on project pages. Pages inside More are not marked.

The dock reorders Work and About with CSS only. The keyboard still follows the order in the document: Home, About, Work, Contact, More.

More is a disclosure button with publications, guestbook, Ask N.A.U., anonymous message, link in bio, CV and the 3D portfolio. External sites open in a new tab. Escape closes it and returns focus to the button. A click or focus outside also closes it.

## Moving between pages

Links load the next page without a full reload. A green cover with N.A.U. and the destination name hides the change. It stays until the new page is in place. After five seconds it lifts, and a small notice says the page is still loading. With reduced motion there is no cover, only that notice after a short wait.

The opening screen appears on the first page of a visit only.

## On the page

- **Quick profile** on Home is a dialog with current work, education and achievements. Escape, the close button or a click outside closes it.
- **Toolkit, journey, services and process** use tabs. Left and Right move between them.
- **Work** filters by category and text as the visitor types and announces the number of matches. Neither is stored in the address.
- **Galleries** open in a dialog. Left and Right change the photo.
- **Guestbook** searches the loaded notes. The preview on Home moves with Previous and Next, which wrap around. It never moves by itself.
- **Identity card** turns on click, Enter or Space.

## Contact

Message and booking are two tabs on one page. Left, Right, Home and End switch between them. Each switch adds a history entry, and Back keeps both forms. Drafts survive leaving the page and reloading, but only in that browser tab. A receipt says what is known: a message was received, or a booking request is waiting for confirmation.

## N.A.U.

The launcher opens a dialog with the question field focused. Closing it returns focus to the launcher, and the conversation continues on the next page. `/chat` shows the same dialog inside the page and hides the launcher. See [the assistant contract](API_CONTRACTS.md#assistant).

## Accessibility rules

- Every control is at least 44 by 44 pixels and shows a visible focus ring.
- Reading works without JavaScript. Forms, tabs and the assistant need it.
- Motion stops with `prefers-reduced-motion`.
- The dock and the launcher must not cover a control or a focused field.
