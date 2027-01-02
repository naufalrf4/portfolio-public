# Change control

The log of scope and release decisions, newest first, followed by the [procedure](#procedure). Entries before 31 December 2026 describe the design prototype and the site before the rebuild. Their “pending” and “not approved” statements are out of date. Links to `archive-evidence/` open only on the owner’s machine, because that folder is not in Git.

## Cleanup · 2 January 2027

Audit fixes and cleanup. Unused code, styles and assets were removed without a visual change. The tests of the retired game prototype left the repository, and its source lives in `portfolio-3d`. The [acceptance gate](QUALITY_GATES.md) replaced the earlier manual gates. The documents now describe the shipped site.

## Release · 31 December 2026

The Astro rebuild of the archive was merged into `main` and published by Cloudflare Pages. Guestbook sign-in changed from credentials in the URL to the [PKCE exchange](API_CONTRACTS.md#guestbook-sign-in) planned under AR-02.

## AR-01 · 30 December 2026

The owner chose an original mid-century engineering archive for naufalrf.net, with a separate, untouched game. Supersede the old comic direction for Public. Preserve the currently deployed [9abcb74](https://github.com/naufalrf4/portfolio-public/pull/1) and the earlier game prototype. The isolated archive review does not change the parent pin, Git branches, production dependencies, Astro source or infrastructure.

## AR-02 · Security boundary

The owner explicitly authorized local Public and Admin remediation **only after visual approval**. Plan a fixed Public callback, short-lived single-use proof sent by POST, a host-only HttpOnly session, server-side token injection, no secrets in telemetry and no personally identifying information in URLs. Leave the 3D protocol isolated. Test with canaries and staging credentials only where authorized. Deployment needs new owner approval.

## AR-03 · Visual decision pending

The current candidate is editable. Approve the tested visual digest, record any changes to scope, then freeze it. Preserve the prior historical packet under [legacy-ledger](archive-evidence/legacy-ledger/PROJECT_SCOPE.md). Older deployment assumptions below describe the previous audit, not the source revision for the archive.

## AR-07 · Current visual candidate, 30 December 2026

The owner requested a more tactile journal, project archive, visitor ledger and Contact experience. Keep the supplied portrait, protect bright details and rotate roles during hover. Change the timeline label to My journey. Use photo selection for achievements and a three-part collaboration panel. Remove CV from More, omit website-type profile links, keep Anonymous Message and Link in Bio in More, and remove the guide visibility setting. The pixel clock adapts the uploaded device reference for this local review. Its publication status remains open.

The [portable file](archive-evidence/ar07/nauatdev.html) has SHA-256 `0af9f27194734e382cfe9912534d50d4d5825819f9f5ac43a339beafacc089ae`. See [AR-07 evidence](AR07_REVIEW.md). No freeze, production edits or deployment. The previous reviews remain available for comparison.

## AR-06 · Prior visual candidate, 30 December 2026

The owner approved AR-05 as a starting point and supplied front, reverse and device references. Keep the original portrait, data contract, seven-section Home and separate game. The [review](AR06_REVIEW.md) records the two-sided pass, rapid profile, responsive Chronomonitor, visitor ledger, social types and PDF reader. Changes stay in the standalone preview. The [earlier portable file](archive-evidence/p1/nauatdev.html) remains available for comparison.

The [portable candidate](archive-evidence/ar06/nauatdev.html) has SHA-256 `45f4ae07dd572cd44a7c38929c4b0abca037a244076c91b796375e006e16b1e4`. It remains editable pending review. No production reset, security implementation, dependency changes, submodule update or release is authorized by this revision.

## AR-05 · Foundation, 30 December 2026

The [review file](archive-evidence/p1/nauatdev.html) has SHA-256 `3183d8f6f57e38da9668c2e0871bf1467e72046242e2b05392f67160d1fb298e`. The owner accepted this version as the foundation for AR-06.

The AR-05 owner request supersedes the AR-04 arrangement. The [navigation](NAVIGATION.md) has a different second and third link on desktop and mobile. Work has only verified project categories. Home has seven sections. Remove the old audio system and unsupported material. Keep the independent playable site external. The owner asked to exclude one organization whose name is present in Admin. The preview filters the entry and its mentions while keeping the real festival project and the source records intact.

The card and portrait share the supplied photograph. Public GETs are allowed. The preview must never submit data to Admin or contact an identity provider. The [communication audit](archive-evidence/p0/communication-contract.md) records the difference between a pending status and the response message. The [review](P1_ARCHIVE_REVIEW.md) records evidence and the current decision. Approval has not been granted for visual freeze, production changes or deployment.

## AR-04 · Superseded layout

This iteration combined both channels in one mounted Contact page, consolidated services into About and retained legacy destinations. AR-05 supersedes the earlier section count and Work inventory.

## P0 planning approved conditionally · 2026-12-28

- Baseline portfolio-public eb9e9c65f35074652e8b297ddad7b3a25d51bc98 on rebuild/astro-from-scratch. Root submodule pin unchanged.
- Scope and outputs are indexed in [Project scope](PROJECT_SCOPE.md). [Test evidence](QUALITY_GATES.md) covers inventory, selected handler behavior and production screenshots. No runtime changes.
- Review findings from architecture, acceptance and content review are tracked in the [matrix](COMPATIBILITY_MATRIX.md). Resolve callback privacy and verify server-only logging before replacing the shell. ContactForm and BookingCalendar import the same api.ts module that configures internal log shipping. Separate browser calls from server configuration and inspect both generated client bundles using synthetic sentinel values. No exposure confirmed.
- [Owner-approved decisions and open privacy gate](P0_VERIFICATION.md). Isolated P1 authorized. Production reset remains deferred.
- Rollback of this packet is documentation-only. Preserve unrelated changes and the original Git pin. No source restoration or deployment is required.

## P1 visual candidate · 2026-12-28

The [review packet](P1_REVIEW.md) covers the isolated `prototype/` directory, portable HTML, recordings, screenshots and tests. Claude’s visual review informed changes to controls, location labels, role-specific work and the avatar. The production baseline is still eb9e9c6. No deployed interface changed.

The owner subsequently directed implementation and deployment as a separate site once the prototype was playable. The callback and analytics privacy finding still applies to this baseline. No Public reset or change to its production pin is included.

## Separate site · 2026-12-29

The verified P1 packet is the visual reference for [portfolio-3d](https://github.com/naufalrf4/portfolio-3d). That repository owns its code, assets, tests, configuration, deployments and release evidence. Keep the legacy guestbook handoff disabled on the new origin until a secure exchange is available. Roll back the new site independently.

## Procedure

Record phase, owner, date, baseline and resulting revision, exact files, interface versions, gate evidence, issue severity, reviewers, explicit approval and rollback reference. A freeze applies only to that approved revision. A critical issue includes data exposure, loss or broken authorization. A high issue includes blocked core journeys, unusable keyboard access or an incompatible runtime. Both block closure.

After freeze, submit a change request with ID, requester, affected interface and consumers, rationale, alternatives, migration and rollback, regression cases and expected impact on budgets. Obtain explicit approval before edits. Execute affected matrix rows, attach evidence and record superseding approval. Reuse unaffected frozen work. Never infer permission to deploy, delete, commit or push from a review.
