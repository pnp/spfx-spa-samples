# Depot Dispatch - solution plan

### December 29 - GitHub sample preparation

- [x] Create gallery metadata, seven labeled fixture captures, three timed presenter
  scripts, a public implementation guide and a [publishing checklist](docs/publishing.md).
- [ ] Set final GitHub coordinates, confirm distribution rights and verify clean
  dependency installation outside the current restricted registry environment.

### December 29 - repeat-use and recovery

- [x] Share immutable whole-list snapshots within one mounted web/user session. Use grouped
  version hints, 15-second return checks, 60-second visible checks and targeted write invalidation.
- [x] Preserve the last good view during transient display checks; force Refresh rechecks readiness.
- [x] Distinguish new and damaged installations, guide restoration and block unsafe setup.
- [x] Verify request budgets, failure and recovery, touch use, build and archive locally.
- [x] Default to empty infrastructure (354 operations). Allow separate consent for
  the 114-row fixed two-depot edition during setup or from a verified empty workspace.
  This is a single linked edition, not arbitrary repeat batches or real-person assignments.
- [x] All lists are required. Configuration, shared data and lookup parents are restore-only.
  Only the seven unseeded author-private leaves qualify for single-list owner review.
  The repair uses the existing manifest lease; it checks storage, eligibility and GUIDs,
  verifies the replacement and changes just its registration. No sample insertion.
- [x] Local candidate **1.0.3.0**, 513,883 bytes, SHA-256
  `DEEC756AE02EC58733B48ABEC7DE8BAA53C2B90734BFB6F894F4D8CE842F76D3`.
  Entry `depot-portal-single-page-application_61b1a91acf18e1365248.js` (549,953 bytes).
  Clean build: 132 tests, 19 lint warnings, no failures. Archive size, media and
  fixture exclusion checks pass. 12 Edge journeys pass including 89 fixture routes,
  touch save/revisit, draft preservation, explicit sample consent and inspector focus.
  Protocol tests: no repeat warm reads, one unchanged check, changed-only downloads,
  conditional repair/restore race, loss of access, schema-only setup and later sample insertion.
- [ ] After deployment, verify the actual new entry, grouped metadata queries and timing,
  owner/member behavior, sample setup and repair on an authorized disposable test web.
  No live deployment or SharePoint writes were made for this update.

This supersedes the original no-memory-cache proposal below. The frozen edition is not a
rolling site-day board. Its linked baseline is required for the existing demo; do not silently
seed an empty or damaged installation, or replace GUID-bound lists during detection.

Previous installed evidence: **Published 1.0.2.0 verified in SharePoint: package/asset hashes match,
62 reachable routes and all eight referenced images pass. Readiness, inspector
accessibility and depot preference saves pass; ready for the user's UX review.**

Prepared: 13 December 2026.

### Published-release validation and follow-up - 14 December 2026

- [x] Verified the user's catalog update: 1.0.2.0, CurrentVersionDeployed=true,
  Deployed=true and no catalog error. Downloaded catalog package SHA-256 and published
  JavaScript SHA-256 both exactly match the locally built release.
- [x] A fresh non-debug tab loads the SharePoint-hosted entry and zero localhost resources.
  Stopped the previous debug server to prove independence.
- [x] Exhausted 62 reachable navigation URLs against real SharePoint data with no page
  errors, missing pages or data alerts. The fixture graph has 89 URLs because its 27
  source-list links are local placeholder destinations rather than SharePoint list URLs.
- [x] Confirmed all six home images, and eight distinct images across the navigation
  graph, decode from app-catalog assets. Broken images reported
  in the original tab were retained localhost references from its debug session, not
  missing published files. Opened the clean published tab for the user.
- [x] Traced the long "Waiting for verified server responses" state to sequential
  metadata requests, not missing data. Ready inspection now reads field collections
  per list, with four bounded parallel read-only verifiers; every field/view/privacy
  check remains. Added a 30-second abort with actionable retry rather than indefinite waiting.
- [x] Found an installed-host dialog lifecycle issue: conditional unmounting of an
  always-open inspector could leave background `aria-hidden` attributes behind.
  The dialog now stays controlled through open/close; detail reads are disabled while closed.
- [x] Local regressions: 122 tests pass, and the strengthened inspector browser check
  verifies background accessibility, focus return and reopening.
- [x] Built, inspected and verified the published 1.0.2.0 package: 508,072 bytes; SHA-256
  `E2AA031B00F2C57BDE8D87F611B77194C2B12257D78AFDEC312CD75C9274113D`.
  Production entry `depot-portal-single-page-application_8f1ee47c89bd35df0779.js`,
  531,525 bytes, no duplicate media/fixture leakage and both size budgets pass.
- [x] Final clean build: 122 tests pass. All 11 isolated Edge journeys pass, including
  repeated inspector opening/closing and accessible-background restoration.
- [x] User published 1.0.2.0 to the existing catalog. Its downloaded package matches
  the local SHA-256. Served JavaScript is 531,525 bytes, SHA-256
  `2BEC78C3C3518D4E4F0881DD29F190DE9B8148C62D2F9CF584A6840D158835E9`.
  No assistant catalog upload, deployment-scope change, reset or reseed was needed.
- [x] Cleared the validation tab's cached-old-bundle selection using temporary static
  HTTP-cache bypass, restored normal caching, then verified an ordinary reload still
  loads the new `8f1ee47c89bd35df0779` entry with zero localhost resources.
- [x] Installed readiness inspection makes 28 field-collection requests. Its metadata
  phase took 4,163ms in one measured run, versus 43,681ms on the previous build.
  These are individual metadata-phase measurements, not end-to-end startup or p95 claims.
- [x] Installed inspector: open, Escape, reopen and Close source desk all pass.
  The dashboard becomes accessible again after each close; focus returns correctly.
  Both themes work without leaving the SharePoint host's background hidden.
- [x] Repeated the full 62-route crawl on installed 1.0.2.0: queue exhausted, no
  placeholder/error views, page errors or broken images.
- [x] Saved Quay Depot through the UI and verified Intake Desk, 27/29, Quay rota,
  The Intake Counter, QC-071 and QC-084. Restored North through the UI, read back its
  preference from SharePoint, and verified the UserPreferences write lease is cleared.
  One retained private preference row is additional user work, not a duplicate seed.
  Page waits use level-1 headings so the depot chooser's level-2 cards cannot satisfy them.
- [x] At a 390px viewport, installed home has no horizontal overflow; mobile navigation
  opens/closes and images remain valid. Restored the original viewport.
- [x] Stopped the temporary follow-up debug server; the clean published North home
  remains available without localhost. No credentials were extracted, replayed or requested.
- [ ] Separate acceptance gates: Contribute/read-only and other-account privacy checks,
  a second hosting web, final visual approval, agreed performance distributions and
  keynote rehearsal. The signed-in owner smoke test does not pass those gates.

### Live provisioning validation - 14 December 2026

- [x] Opened the authenticated SPA in the user-selected `spatest2` web.
- [x] Reproduced the reported list-creation HTTP 400 on the installed release.
- [x] Added a strict JSON-light list-creation regression test and confirmed it fails
  against the original verbose `__metadata` payload.
- [x] Removed the verbose annotation from list-shell writes; existing lists, schema
  versions, seed versions and application identities are unchanged.
- [x] Pass all 12 provisioning tests and the final 120-test production build; produce
  the corrected 1.0.1 / 1.0.1.0 package. Archive inspection passes.
- Initial list-payload-only candidate was superseded by the complete correction below.
- Final corrected package: 507,881 bytes; SHA-256
  `D1AA8B4EFECE87C959CF75D42CE457A40176060F875DA6177C0F72E26CC01083`.
- Corrected production entry:
  `depot-portal-single-page-application_fd8b9ffc7d2e85a03764.js` (530,871 bytes).
- The live page was still loading the original `e3082f876f6813b88018` catalog entry.
  Read-only site inspection confirmed zero owned lists after the failed request.
- Started the supported HTTPS Heft debug server using the already-trusted development
  certificate, with no catalog publication or tenant-policy change. The SharePoint
  debug-consent prompt requires the user's approval before corrected code is loaded.
- [x] After approval, verified the local bundle loaded and list creation succeeded with
  HTTP 201, JSON-light Content-Type and no verbose request annotation.
- [x] Diagnosed a subsequent live ETag failure: the same coordinator query returned no
  ETag with `odata=nometadata`, and a real `odata.etag` with `odata=minimalmetadata`.
  Responses now request minimal metadata; write bodies remain JSON-light. No wildcard
  ETags or fabricated versions are used.
- [x] Corrected SharePoint's own-item privacy/unique-column incompatibility without
  granting broader read access. The seven private RecordKeys stay indexed; app mutations
  use conditional, renewable leases on their existing Setup manifest rows.
  Lists/fields/indexes remain 27/191/81; server unique constraints are 21, not 28.
- [x] All 39 data tests pass, including concurrent private creates, conditional release,
  foreign-owner protection, expiry recovery, heartbeat cleanup and the native schema
  restriction. Shared lease metadata contains no note bodies, private keys or selections.
- [x] Load the corrected code through supported debugging and validate real
  provisioning/resume against this web. The old installed bundle must not be mistaken
  for the fix; no list deletion or reset is required.
- [x] Native read-back: 27 lists, 114 seeded business rows, 28 setup rows, coordinator
  Ready with 468/468 verified operations and its lease cleared.
- [x] All seven private lists retain ReadSecurity=2 and WriteSecurity=2.
- [x] Independent native field-metadata read-back confirms 191 app-authored fields,
  81 indexed definitions, 21 server unique constraints, and correctly indexed,
  non-unique RecordKeys on all seven author-private lists.
- [x] A real prepared bench-slip insert returned HTTP 201, read back as current edition
  04 / Service Stores, enabled printing, and cleared its manifest write lease. The
  retained verification artifact is one additional private business row: 115 business
  rows / 143 total after the smoke test, not a duplicate seed.
- [x] Fresh subsequent entry reached North Depot in one measured 3,583ms run, with zero
  business/schema POSTs and no page alert. This is one measurement, not a p95 claim.
- [x] Final clean production build: 120 tests passed, zero failures. All 11 isolated Edge
  UX journeys still pass and exhaust 89 reachable URLs. Archive inspection passes.
- [x] User published the correction, subsequently superseded by verified 1.0.2.0 above.
  The browser now uses the clean installed release. No tenant policy was changed.

## 1. Approval boundary

The user subsequently authorized independent implementation and testing on 13 December
2026, using the proposed defaults and tracking progress here. Destination-web selection,
live mutation consent, asset clearance and tenant publication remain explicit boundaries.
No live destination was supplied during initial planning. On 14 December the user
selected `spatest2` and authenticated in the shared browser. The user performed the
catalog updates; the assistant did not upload packages or change deployment scope.
Never guess or broaden a live destination.

Follow the active SPA-1 through SPA-12 sections of
[the root creation rules](agentic-creation-rules-spa.md). The collapsed legacy Copilot
component playbook is inactive. The existing generic rules do not need a product-specific
rewrite; proposed Depot Dispatch decisions and exceptions are recorded here.

### Decisions to approve before implementation

- [x] Approve the complete retained experience below, not just the first depot dashboard.
- [x] Approve **Depot Dispatch** as the visible product name within the reference's
  **ZavaCore / Field Services** branding; preserve the generated Depot Portal identities.
- [x] Approve the proposed **27 current-web lists**, **191 custom fields**, and
  **114 illustrative business records**, plus **28 operational setup records**.
- [x] Approve moving the reference's browser notebook into SharePoint, with author-scoped
  records and the permission limitations described in section 6.
- [x] Approve retaining the supplied **2 December 2026 edition**, with explicit edition
  labeling rather than presenting its dates as today's operational information.
  Date-relative cards use the editable edition date; an automatic rolling-date seed
  generator is not included.
- [x] Approve retaining the HR/pay screens using one explicitly fictional sample employee.
  They are not the signed-in user's actual rota, leave entitlement, or pay.
- [x] Approve the supplied light appearance as the fidelity baseline and a separately
  reviewed dark companion. This reference is light, unlike the generic rules' historical
  description of a dark reference.
- [ ] Confirm destination web, app catalog/deployment scope, authorized test sites/accounts,
  depot/company time zones, asset/font clearance, and rehearsal viewport.
- [ ] Approve the proposed performance and visual acceptance targets in section 10,
  or revise them before treating them as commitments.

Plan approval permits agreed implementation. It does **not** substitute for the running
application's explicit provisioning consent or authorization to mutate a live test site.

### Execution update - 13 December 2026

- [x] User authorized independent creation/testing and the proposed scope/defaults.
- [x] Installed compatible Fluent UI v9, focused D3, host API dependencies and isolated
  preview tooling; preserved the scaffold's exact SPFx line and GUIDs.
- [x] Implemented the narrow host contract/current-web transport and verified supported
  SPA/context API types. Targeted host lint: zero errors, two intentional REST-null warnings.
- [x] Copied only the referenced depot assets; bundled SIL-licensed Roboto Condensed
  700/800 and its notice; authored a local setup GIF/static alternative.
- [x] Complete canonical schema/seeds, repositories and protocol/provisioning tests.
- [x] Complete the reusable portal UI and retained interactions.
- [x] Complete and browser-test the explicitly labeled isolated UX review harness.
- [x] Pass production tests/build and archive audit; record exact bytes/hash.
- [x] Complete authenticated owner provisioning and installed-release smoke tests:
  resolved on 14 December using the user-selected web and normal browser sign-in.
  CLI authentication remains separate. Other-account permissions are still unverified.

The local source/preview work proceeds while external P1 tenant gates remain open;
this is not evidence that the full phase gate or live readiness has passed.

Final local verification: **112 Jest tests passed**, **11 real Edge browser journeys
passed**, and the navigation crawler exhausted **89 reachable URLs** with no page-render
errors or placeholder screens. The UX review service is running on
**http://127.0.0.1:4322**, bound to loopback only. Its data is explicitly isolated fixtures;
changes reset on reload. Restart with `npm run preview` if the machine/server is stopped.

Dependency audit after installation: **48 advisories** (2 low, 44 moderate, 1 high,
1 critical). The high `sockjs` and critical `websocket-driver` findings are transitive
to the SPFx development build rig; npm's suggested fix changes that rig to `1.22.2`,
which would violate this beta SPA scaffold. No forced framework change or audit
suppression was applied. Production impact and a supported upstream remediation remain
open; the local review server binds only to loopback. Full machine-readable audit evidence
is in the session files, not represented as a clean security bill of health.

Schema correction during implementation: **81 indexed columns, not the original 69**.
All 29 Restrict-delete lookups require indexing, adding twelve lookup indexes omitted
from the draft. This is a service-required correctness change, not twelve extra fields
or lists. Other inventory totals are unchanged; see [data boundary notes](src/data/README.md).

## 2. Discovered scaffold and fixed boundaries

| Area | Discovered baseline / requirement |
| --- | --- |
| Host | Generated `SinglePageApplication`, extending `BaseSinglePageApplication` |
| SPFx | Exact runtime/build/lint line `1.25.0-beta.0-61102155` |
| React | React / ReactDOM `18.3.1`; existing compatible type packages |
| TypeScript | `~5.8.3` |
| Build | Heft with `@microsoft/spfx-web-build-rig`; no Gulp or replacement scaffold |
| Node | `>=22.14.0 <23.0.0 || >=24.12.0 <25.0.0 || >=26.0.0 <27.0.0` |
| Component ID | `f5fdf368-7d1d-40a2-a7ba-ed79a959f3ba` |
| Component alias | `DepotPortalSinglePageApplication` |
| Solution ID | `fe7575a2-d185-4165-b3c7-25edb5bd5ea2` |
| Feature ID | `9580c9e5-249c-4fd6-beb6-54767beb19f8` |
| Discovered scaffold versions | npm `0.0.1`; solution/feature `1.0.0.0` |
| Built review release | npm/component `1.0.0`; solution/feature `1.0.0.0`; all original GUIDs and alias preserved |
| Package | `sharepoint\solution\depotportal.sppkg` |
| Production command | `npm run build`: `heft test --clean --production && heft package-solution --production` |
| Focused test entry | `npm test`; use existing Jest/Heft infrastructure |
| Tenant configuration | Development tenant is still a placeholder; beta SPA availability is unverified |
| Current application | Localized starter component and one escaping/render test; no business integration |
| Version control | Workspace is not currently a Git repository; do not initialize one automatically |

Baseline sources:
[package manifest](package.json),
[SPA entry](src/DepotPortalSinglePageApplication.tsx),
[component manifest](src/depot-portal-single-page-application.manifest.json),
[solution configuration](config/package-solution.json),
[serve configuration](config/serve.json), and [README](README.md).

Implementation boundaries:

- Keep the SPA class a thin bootstrap/disposal adapter and retain its persistent React root.
- Mount one reusable, host-independent React application. Pass narrow typed contracts for
  current web identity, authenticated user, owner document/element, SharePoint transport,
  and optional standalone navigation/layout integration.
- Keep supported `SPHttpClient` adaptation outside React/domain code. No full SPA context
  in application props; no business calculations or provisioning in the SPA subclass.
- Use Fluent UI v9 for accessible common controls and scoped theme/portal infrastructure.
  Use focused D3 scale/shape modules for the share-price line; React owns rendering.
  Native semantic meter/SVG artwork are appropriate, documented component-level choices.
- Scope styles, portals, IDs, event handlers, fonts and viewport layout to the app instance.
  Do not hide SharePoint chrome or modify global body styles.
- No web part, Copilot component, agent/plugin manifest, Teams tab, separately hosted
  service, external HR/TMS connection, stock-feed subscription, or site-homepage change.

## 3. Reference analysis and fidelity contract

### Inspected reference

Design entry:
[Depot Dispatch HTML](<Q:/solution designs/zava intranet portal designs/Portals/depot-dispatch/index.html>).

| Source | Responsibility |
| --- | --- |
| [depot.js](<Q:/solution designs/zava intranet portal designs/Portals/depot-dispatch/depot.js>) | Two depots, hero, manual, rota, notices, equipment notes, bench slips, contacts and help desks |
| [edition.js](<Q:/solution designs/zava intranet portal designs/Portals/depot-dispatch/edition.js>) | Editorial composition, featured news, CEO letter, HR guidance, dining, company events and closes |
| [desk.js](<Q:/solution designs/zava intranet portal designs/Portals/depot-dispatch/desk.js>) | Opening return snapshots, exceptions/candidates, handover notes, access bulletins, payroll examples and extended news/calendar |
| [depot.css](<Q:/solution designs/zava intranet portal designs/Portals/depot-dispatch/depot.css>) | Industrial-paper styling, two depot drawings, ticket/binder/print treatments, responsive composition and slip motion |
| [shared portal script](<Q:/solution designs/zava intranet portal designs/Portals/shared/portal.js>) | Shell, routes, search, directory/profile/help, notebook persistence and downloads |
| [shared daily script](<Q:/solution designs/zava intranet portal designs/Portals/shared/daily.js>) | Tools, reading list, HR/leave/pay, events, menu, stock chart and their actions |
| [base stylesheet](<Q:/solution designs/zava intranet portal designs/Portals/shared/base.css>) and [daily stylesheet](<Q:/solution designs/zava intranet portal designs/Portals/shared/daily.css>) | Shared typography, controls, layouts, breakpoints, print and motion behavior |
| [local assets](<Q:/solution designs/zava intranet portal designs/Portals/assets>) | Logo, depot model, worker/crew/profile and editorial images |

The HTML body is populated by these scripts. It is not a standalone static dashboard.
The source currently keeps domain facts in JavaScript and notebook records in localStorage;
neither is the production data architecture to retain.

Planning inspection included rendered North desktop, Quay mobile at 390 x 844,
depot switching, and a desktop receipt-match detail. Source inspection covered the
remaining route/action definitions. This is not exhaustive visual or interaction approval.

### Composition to reproduce

- Warm paper background `#eae7d9`, near-black olive ink, dark olive rails,
  saturated orange `#ff7b37` / `#ff864a`, square edges and thin technical rules.
- Orange 9px left rail; condensed uppercase display type; monospaced edition labels;
  restrained body typography and dense, editorial rather than generic card composition.
- Desktop hero approximately 65/35: dotted drawing sheet with North's axonometric yard
  or Quay's intake plan, beside a dark shift rail and rotated, clipped orange work ticket.
- Preserve the drawing callouts, previous/current return-point hierarchy, edition,
  shift, local news/briefing links, and notice-owner treatment.
- Preserve the return-control band, three-part count/exception/bulletin structure,
  tool/event counter, dark news wire, lined-paper HR/lunch area, and CEO/stock closing row.
- Preserve the manual's physical binder composition, directory marks, article margins,
  date leaves, selected/read/pinned/saved states and printable bench slip.
- Reference navigation collapses around 1060px; layouts adapt around 850px and stack
  around 700px, with compact header/search behavior around 510px and shortcuts at 450px.
  Implement equivalent container-width behavior without assuming full viewport ownership.
- Preserve the mobile rota shortcut and drawing -> ticket -> field-links reading order.
  Keep the short slip-entry animation, with a fully usable reduced-motion equivalent.

### Proposed intentional differences

1. Replace localStorage business state with real current-web list reads/writes. Revise
   "this device", "browser notebook" and save confirmations to describe actual persistence.
2. Replace the footer's gallery-only "Workplace directory" link with **Data & definitions**;
   retain Company home as the internal network view.
3. Keep the signed-in identity in the app profile; show the fictional employee identity
   explicitly inside illustrative rota/HR/pay content. Do not impersonate Mauricio.
4. Add a visible light/dark switch, honest latest-read/error status and explicit Refresh.
   Theme-only localStorage may be namespaced by web and component; no business data goes there.
5. Add polished first-run/setup states, source-data links and a live-data inspector.
   Keep the source's full-page details; do not turn every page into a modal.
6. Replace destructive "Reset notebook" with **Reset view**: route/filter/temporary selections
   only. It never deletes SharePoint rows or silently restores sample records.
7. Label frozen sample dates as an edition and prices as an illustrative closing-price
   bulletin. "Live SharePoint" means fresh reads, not today's dispatch activity or market feed.
8. Use timezone-correct invitations rather than the prototype's floating calendar timestamps.
9. Keep payroll amounts and personal note bodies out of global search. This is an intentional
   privacy tightening, not a promise that hiding amounts in the UI is an authorization boundary.

### Asset and typography tasks

- [ ] Bundle the used `c.png`, `yard.svg`, `worker.jpg`, `depot-crew.webp`,
  `depot-profile.webp`, and three `depot-news-*.webp` images after clearance.
  Do not copy unrelated gallery assets.
- [ ] Rebuild Quay's inline SVG as scoped React artwork; drive both drawings' business
  labels and accessible descriptions from current return-order records.
  The building artwork is illustrative, not a live geographic or capacity visualization.
- [ ] Resolve the reference's Bahnschrift Condensed / Arial Narrow / Segoe UI and mono
  font strategy. Confirm redistribution rights before bundling any font. If a licensed
  substitute or a system-font exception is needed, obtain visual approval explicitly.
- [ ] Bundle a cleared provisioning GIF and static reduced-motion poster, with real
  progress text remaining authoritative. No CDN, font service or remote animation.
- [ ] Sign off light and dark tokens, every surface/state, image treatments and print.

## 4. Page, control and dialog inventory

Routes are application routes, not new SharePoint pages. Preserve deep links and
back/forward navigation in the standalone host; another host can use in-memory routing.

| View / routes | Retained behavior and acceptance contract |
| --- | --- |
| Shell / all routes | Brand home, six primary links, six employee shortcuts, search, profile, breadcrumbs, responsive menu, skip link, status; add theme/refresh without crowding the composition |
| Depot desk / `home` | Coordinated selected-depot hero, current order, shift, local news/briefing, return band and all daily modules |
| Company / `company`, `depots` | Network introduction and two depot choices; switching updates the complete local context, never rewrites another depot's saved work |
| Manual / `manual`, `returns`, `handover` | Binder contents, current local return order and network FS-12 reference; revision, owner and source facts remain list-driven |
| Slip / `slip-north`, `slip-quay` | Prepare a persisted artifact from a fresh order read; validate original depot/revision on open and print; stale or wrong-depot copies cannot masquerade as current |
| Rota / `rota` | Three dated assignments for the fictional sample employee at the selected depot, local times, briefing and handover guidance |
| Local news / `notice` | Selected depot's news, owner, desk and related briefing |
| Equipment / `equipment` | Required trimmed asset label <=50 and detail <=750 characters; save own prepared issue record; list saved records only after confirmed writes/read-back; no technician dispatch |
| Returns / `return-control` | Published opening received/matched facts, all exceptions and separately computed own notebook remainder; no implied posting to an external source register |
| Receipt / `match-<case>` | Three candidate slips; both case label and loan must match; reject wrong/ambiguous candidate or wrong depot; save one own match per exception and reread dependencies |
| Access / `yard-bulletin` | Depot-specific notice; read/unread is per user and per notice edition, not a formal safety acknowledgement |
| Tools / `my-tools` | Seven available tools; four default pins; pin/unpin persists independently per user, without hiding the complete shelf |
| News / `newsroom`, `news-reports`, `news-bulletins`, `news-<key>`, `ceo-letter` | Twelve news stories in filters, plus CEO letter; feature imagery, section text, related routes, saved reading; manual content is excluded from newsroom counts |
| Calendar / `events`, `events-week-one`, `events-week-two`, `events-later`, event detail routes | Selected local briefing plus nine network sessions; date filters, own saved agenda across depot changes, save/remove and valid `.ics` download |
| Dining / `lunch` | Selected depot's canteen, five dated menus, edition-day highlight, prices, hours, access and ingredient-sheet guidance; do not promise allergen data not supplied |
| HR / `hr`, `leave`, `pay-benefits` | Clearly illustrative balance/pay cycle; weekday plans within configured period, overlap and balance validation; no leave submission, approval or balance deduction |
| Pay / `my-pay` | Three completed sample months; fetch amounts only on explicit View statement; compute totals, focus statement, hide on period change/route exit/Hide and return focus |
| Treasury / `share-price` | Latest two closes determine change; D3 line and exact five-row table follow dated list records; explicit currency and as-of date |
| Directory / `people`, `person-1`, `person-2` | Two duty contacts, depot, hours, role, expertise, biography and related briefing; route aliases resolve stable record keys, not array positions |
| Help / `help`, `desk-1`, `desk-2` | Two service desks; subject <=90 and detail <=1200 characters; own saved preparation notes and `.txt` download; no support ticket is submitted |
| Profile / `profile`, `preferences` | Authenticated identity, own shortcuts/agenda and workspace/data explanation; Reset view is non-destructive |
| Search / `search?q=...` | Fresh, permission-trimmed app-list content and registered routes, deterministic ranking, empty/no-match/error states; no tenant-wide search claim or persisted search index |
| Added data surface / Data & definitions | List links, schema/seed versions, illustrative origin, edition vs read time, units/formulas, permissions and safe editing guidance |
| Added inspector / return or stock data dialog | Independently fresh dependency-scoped data/table, calculation basis, list links, own loading/error/retry/read time; dashboard remains visible and unchanged underneath |
| Added setup flow | No-write inspection -> consent -> genuine progress -> verified live entry, plus insufficient rights, concurrent setup, partial failure, resume and schema-conflict states |
| Unknown / removed record | Explicit not-found/integrity state with appropriate navigation; never substitute a different record or fabricated zero |

All writes show pending state, disable duplicate submissions and report failures explicitly.
Success is shown only after the actual operation and required read-back succeed.
Downloads are artifacts, not submissions; invoking Print cannot prove a physical print completed.

User's additional acceptance requirement: **every navigation node must lead to a real,
polished, functioning demo experience**. No dead-end primary/shortcut links, generic
placeholder leaf pages, "coming soon" screens or decorative-only action controls.
Browser validation must crawl the complete retained route inventory and exercise its
meaningful actions, not just verify that the home page renders.

Dialogs must trap/restore focus, support trusted Escape and close controls, preserve the
active theme and use the owning document. No new fullscreen control is proposed because
the reference has none; adding one requires a reviewed scope change.

## 5. Proposed current-web list model

Every list below lives in the exact SharePoint **web hosting the SPA**, including a
subweb when applicable. Never derive data scope from the tenant root or a hard-coded site.
Static images/fonts remain packaged application assets; all business facts, user work and
persistent setup state are list-backed. No Graph, external stock service or HR/TMS backend
is needed for this scope.

### Field conventions

- Stable list keys below produce deterministic URLs such as `Lists/DDDepots`, with
  readable titles such as "Depot Dispatch - Depots". Mark ownership with the preserved
  component ID and register actual list GUIDs in Setup. Matching names alone prove nothing.
- Every list has custom **`RecordKey: Text`**, required and indexed. Twenty shared lists
  enforce uniqueness in SharePoint. Seven author-private lists use manifest-based write
  coordination because SharePoint forbids unique columns with author-only reads. Business
  keys are portable strings; lookup item IDs are resolved per destination web.
  SharePoint item IDs may appear in friendly note references, not durable domain keys.
- Reuse built-in `Title` as the human-readable label/subject. Built-in `ID`, `Author`,
  `Editor`, `Created` and `Modified` are not counted as custom fields.
- Notation: `T` = Text <=255; `M` = plain multiline editorial/user text; `N0` = integer
  Number; `N2` = Number with two decimals; `C(...)` = single Choice; `B` = Boolean;
  `D` = DateTime with date-only display; `DT` = UTC DateTime; `Money` = Currency with two
  decimals; `L(X)` = single Lookup to list X; `P` = single Person field.
- Fields are required unless suffixed `?`. Setup's discriminated record shapes are
  described below. Lookup targets are actual list GUIDs, never portable numeric IDs.
- Money stores actual major-unit amounts, not formatted strings or prototype integer
  cents. CurrencyCode is an explicit ISO code; sample monetary data is USD with the
  corresponding verified SharePoint currency locale. Calculate in integer cents and
  round only for defined outputs. Display percentages in points, not fractions.
- Minutes are integers 0..1439 since local midnight. Validate local opening < closing
  for the supplied daytime service. Convert dated shifts/events to UTC using confirmed
  depot/event zones; do not silently assume browser time or invent an unconfirmed zone.
- Date-only serialization must preserve the intended calendar day through real SharePoint
  read-back in the chosen regional settings. No more than five Number decimal places.
- M fields contain prose, not encoded relationships, chart arrays, settings objects or
  payroll blobs. SectionKind determines rendering of editorial paragraphs/ordered lines.
- All custom fields must appear in useful editable list views; optional polymorphic
  lookup columns are explained, not hidden. Enforce constraints on read and before writes.

### Schema and seed inventory

Custom-field counts **include RecordKey**, exclude built-in Title, and include lookup fields.
Additional indexes below exclude the universal RecordKey index. `Author` is built-in.

| List key | Custom fields after RecordKey | Fields | Initial rows | Additional indexed fields |
| --- | --- | ---: | ---: | --- |
| Settings | EditionDate:D, PlanningStart:D, PlanningEnd:D, CompanyTimeZone:T, CurrencyCode:T, HrIntro:M, CoverGuidance:M, PayIntro:M, PayCopy:M, BenefitsCopy:M, PayrollDate:D, PayrollCutoff:DT, ToolIntro:M, HelpIntro:M | 15 | 1 | - |
| Depots | Code:T, Desk:T, TimeZoneId:T, DrawingKind:C(NorthYard,QuayPlan), IsDefault:B | 6 | 2 | Code, also unique |
| Contacts | Depot:L(Depots), Role:T, Team:T, DeskHours:T, Skills:T, Biography:M, Bring:M, RelatedEvent:L(Events)? | 9 | 2 | Depot, RelatedEvent |
| ReturnOrders | Depot:L(Depots), Edition:T, PreviousPoint:T, ReturnPoint:T, EffectiveDate:D, OwnerContact:L(Contacts), CounterInstructions:M | 8 | 2 | Depot, OwnerContact |
| Rota | EmployeeSample:L(EmployeeSamples), Depot:L(Depots), StartsAt:DT, EndsAt:DT, Duty:T | 6 | 6 | EmployeeSample, Depot, StartsAt |
| Notices | Depot:L(Depots), Kind:C(DepotNews,Access), PublishedOn:D, Edition:T, Lead:M, Body:M?, OwnerContact:L(Contacts), RelatedEvent:L(Events)? | 9 | 4 | Depot, Kind, PublishedOn, OwnerContact, RelatedEvent |
| ReturnSnapshots | Depot:L(Depots), CapturedAt:DT, ReceivedCount:N0, MatchedCount:N0 | 5 | 2 | Depot, CapturedAt |
| ReturnExceptions | Snapshot:L(ReturnSnapshots), CaseLabel:T, LoanReference:T, ReceivingCounter:T, Reason:M | 6 | 5 | Snapshot, CaseLabel |
| ReceiptCandidates | Exception:L(ReturnExceptions), ReceiptReference:T, CaseLabel:T, LoanReference:T | 5 | 15 | Exception |
| HandoverMatches | Exception:L(ReturnExceptions), Candidate:L(ReceiptCandidates) | 3 | 0 | Author, Exception, Candidate |
| EquipmentIssues | Depot:L(Depots), AssetLabel:T, Detail:M | 4 | 0 | Author, Depot |
| Articles | Kind:C(Feature,Bulletin,Leadership,Manual), PublishedOn:D, Topic:T, AuthorName:T, Deck:M, Quote:M?, Edition:T?, ImageAsset:T?, ImageAlt:T?, ImageCaption:T?, RelatedRoute:T?, RelatedLabel:T?, SortOrder:N0 | 14 | 14 | Kind, PublishedOn |
| ArticleSections | Article:L(Articles), SortOrder:N0, SectionKind:C(Paragraph,Section,OrderedList), Body:M | 5 | 20 | Article, SortOrder |
| Events | Depot:L(Depots)?, StartsAt:DT, EndsAt:DT, TimeZoneId:T, Location:T, OwnerName:T, Lead:M, Agenda:M, AgendaFormat:C(Paragraph,OrderedList), Bring:M? | 11 | 11 | Depot, StartsAt |
| Tools | Route:T, Description:T, Icon:C(clock,book,tag,people,file,grid), DefaultPinned:B, SortOrder:N0 | 6 | 7 | SortOrder |
| Dining | Depot:L(Depots), OpensMinute:N0, ClosesMinute:N0, PlatePrice:Money, SoupPrice:Money, CurrencyCode:T, OwnerName:T, ServiceInstructions:M | 9 | 2 | Depot |
| Menus | DiningService:L(Dining), MenuDate:D, MainDish:T, VegetarianDish:T | 5 | 10 | DiningService, MenuDate |
| EmployeeSamples | AvailableLeaveDays:N2, IsIllustrative:B | 3 | 1 | - |
| PayStatements | EmployeeSample:L(EmployeeSamples), PeriodStart:D, PeriodEnd:D, Regular:Money, Allowances:Money, Tax:Money, Benefits:Money, CurrencyCode:T | 9 | 3 | EmployeeSample, PeriodEnd |
| ServiceDesks | OwnerName:T, LocationHours:T, Description:M, Instructions:M | 5 | 2 | - |
| UserPreferences | SelectedDepot:L(Depots) | 2 | 0 | Author, SelectedDepot |
| UserSelections | Kind:C(ToolPin,Reading,Agenda,NoticeRead), Tool:L(Tools)?, Article:L(Articles)?, Event:L(Events)?, Notice:L(Notices)?, IsActive:B | 7 | 0 | Author, Kind, Tool, Article, Event, Notice |
| LeavePlans | EmployeeSample:L(EmployeeSamples), StartDate:D, EndDate:D | 4 | 0 | Author, StartDate, EndDate, EmployeeSample |
| HelpNotes | ServiceDesk:L(ServiceDesks), Body:M; built-in Title holds the subject | 3 | 0 | Author, ServiceDesk |
| PreparedSlips | ReturnOrder:L(ReturnOrders), Depot:L(Depots), SourceVersion:T, PreparedEdition:T, PreparedEffectiveDate:D, PreparedPreviousPoint:T, PreparedReturnPoint:T, PreparedOwnerName:T | 9 | 0 | Author, ReturnOrder, Depot |
| ShareCloses | Symbol:T, CloseDate:D, ClosePrice:Money, CurrencyCode:T | 5 | 5 | Symbol, CloseDate |
| Setup | EntryKind:C(Coordinator,ListManifest), AppId:T, WebId:T, SchemaVersion:N0, SeedVersion:N0, State:C(Provisioning,Ready,Failed)?, RunId:T?, LeaseExpiresAt:DT?, HeartbeatAt:DT?, Stage:T?, CompletedCount:N0?, ExpectedCount:N0?, LastError:M?, ConsentedAt:DT?, ConsentedBy:P?, OwnedListKey:T?, OwnedListId:T? | 18 | 28 | - |
| **Total** | **26 business lists + 1 setup list** | **191** | **142** | **54 additional + 27 RecordKey = 81 index definitions** |

Further schema details:

- There are **29 domain Lookup fields** and one setup Person field. Avoid excessive
  lookup expansion; use explicit selects, dependency-scoped requests and paged reads.
- Server unique constraints total **21**: twenty shared-list RecordKeys plus Depots.Code.
  Seven private-list keys are app-coordinated, not server-enforced unique columns.
- Setup has one coordinator row and 27 list-manifest rows, including its own list.
  Common identity/version fields are required for both shapes. State/progress/consent
  belong to the coordinator. Manifest rows may also carry their own per-list write lease;
  RunId/lease/heartbeat are populated only while owned, never with private record content.
  OwnedListKey/OwnedListId are required only for manifest rows. Validate the union.
  Its 28 rows are operational metadata, not illustrative business records.
- Fourteen Articles = three features + nine bulletins + one leadership letter + one
  network manual standard. Newsroom count remains twelve, not fourteen.
  Twenty sections = six feature sections + nine bulletin sections + three CEO paragraphs
  + two manual sections. Paragraph titles are editorial list labels, not visible headings.
- UserSelections requires exactly one target lookup consistent with Kind. ToolPin rows
  retain explicit false overrides, so unpinning a default tool survives the next visit.
  No pin override means use the freshly read Tools.DefaultPinned policy.
- Per-user deterministic keys combine the authenticated author with the stable target key;
  access is still enforced by SharePoint permissions, not by guessing-resistant keys.
  Use the notice key plus edition for NoticeRead. New notes/plans use stable UUID keys.
- PreparedSlips are deliberately persisted prepared-document snapshots, not a data cache.
  Keep original depot, source version and printed facts; always read the artifact and
  current order fresh. A later source edit causes a stale/current check, not relabeling.
- Enable appropriate list versioning and verify friendly references, field lengths,
  description/help text, lookup deletion protection and editable default views against
  the service. No automatic cascading deletion of user records.

## 6. Ownership, permissions and data integrity

- [ ] Bind every repository/provisioning call to the current web URL/ID through the
  supported SPA service boundary; use the signed-in SharePoint session, never credentials.
- [ ] Verify ordinary read access, Manage Lists for setup, and required item-write rights.
  A reader without setup rights sees a useful site-owner handoff, not an elevation prompt.
- [ ] Configure the seven own-record lists: HandoverMatches, EquipmentIssues,
  UserPreferences, UserSelections, LeavePlans, HelpNotes and PreparedSlips.
  Use SharePoint's supported own-created-item read/edit settings and explicit author filters.
  Verify Add/Edit/Delete capabilities only for the actions actually offered.
- [ ] Explain that administrators and users with Manage Lists can access/manage these
  records; typical site Members with Edit may also have those rights. Test with an actual
  Contribute-level account. Do not call these lists a confidential HR system.
- [ ] Keep public editorial/operational records editable through normal list permissions;
  never widen access automatically. Any additional role/inheritance changes require
  explicit approval and the actual permission to perform them.
- [ ] Reject foreign-web lookup targets, unknown asset/route keys, missing or duplicate
  relationships, negative counts/prices, invalid dates and impossible sample states.
  Show actionable integrity errors with relevant source-list links.
- [ ] Require one default depot, one current order and dining service per depot, and
  one applicable opening snapshot per depot/edition. Missing data is not a zero.
- [ ] Validate `0 <= MatchedCount <= ReceivedCount`; exceptions for a snapshot reconcile
  to ReceivedCount - MatchedCount. Saving a handover match never changes either source count.
- [ ] Validate receipt-candidate membership and an unambiguous exact case/loan match using
  fresh records. Handle an existing note made invalid by subsequent source edits.
- [ ] Validate event/shift start < end, owner/depot relationships, unique menu dates,
  period boundaries, finite chart values, consistent currencies and chronological closes.
- [ ] Leave planning counts Monday-Friday inclusively, rejects empty/reversed/out-of-period
  ranges and overlapping own plans, and limits their sum to the illustrative balance.
  Local holidays and irregular duty patterns still require coordinator confirmation.
- [ ] Use ETags for edits and meaningful conflict/retry UX. Reconcile uncertain creates
  by RecordKey. A page refresh or concurrent save cannot create duplicate user records.
- [ ] Treat direct list edits as authoritative, including user deletions after Ready.
  Do not repair domain facts with hidden normalization or automatically reseed them.

The fictional employee and sample pay statements are shared illustrative content, visibly
labeled as such. Actual payroll, confidential case details, credentials, medical information
and bank data are outside scope. Do not seed genuine people/account/pay records.

## 7. Data dependency and calculation matrix

Settings, authenticated identity and the selected-depot resolution form the shell context.
Each surface additionally reads only its necessary domain dependencies; an inspector
reads its own dependency set without replacing the dashboard generation.

| Surface / output | List dependencies | Calculation / behavior / mutation proof |
| --- | --- | --- |
| Selected depot and drawing | Depots, UserPreferences, ReturnOrders | Own explicit choice or the one list-defined default; drawing kind and previous/current labels change together |
| Hero order / printable revision | ReturnOrders, Contacts, Depots, PreparedSlips | Edition/effective/owner/point from live facts; preparation snapshots a fresh version; later edits invalidate "current" status |
| Shift and rota | EmployeeSamples, Rota, Depots | Sort selected employee/depot assignments by UTC instant, display in depot zone; source time edits change hero and rota |
| Local news / access notice | Notices, Contacts, Events, UserSelections | Select Kind/depot/edition; own read status is separate from editorial content and other depot editions |
| Opening receipt meter | ReturnSnapshots | MatchedCount / ReceivedCount; accessible exact numerator/denominator and percentage; zero received is "no returns", not a fabricated completion percentage |
| Own remaining handover | ReturnSnapshots, ReturnExceptions, ReceiptCandidates, HandoverMatches | Exceptions less valid own matches; initial North 3, Quay 2; matching changes remainder only, not the published opening tally |
| Receipt detail / inspector | ReturnExceptions, ReceiptCandidates, ReturnSnapshots, Depots, HandoverMatches | Candidate must belong to exception and match both identifiers; show exact evidence and fresh source state |
| Equipment records | Depots, EquipmentIssues | Own records for selected depot, newest first; confirmed insert then dependency-scoped reread |
| News, manual standard, CEO | Articles, ArticleSections, UserSelections | Filter by Kind, order sections and publication dates; derive story/saved counts; narrative edits appear without redeploying |
| My Tools | Tools, UserSelections | Explicit own override else DefaultPinned; sort by list order; no hard-coded pinned array |
| Events and agenda | Events, Depots, UserSelections | Selected-depot events plus network events; date-window filters; saved other-depot events retain original source identity |
| Calendar download | Events | Current title/location/start/end and stable UID; escaped/folded standards-compliant ICS with UTC instants and correct duration |
| Lunch | Dining, Menus, Depots | Match selected depot and edition date; sort that week's menu dates; format typed prices/currency and local opening minutes |
| HR overview / benefits | Settings, EmployeeSamples, LeavePlans | Read illustrative balance and real configured payroll/cutoff dates; count own saved plans separately from entitlement |
| Leave plan | Settings, EmployeeSamples, LeavePlans | Inclusive weekday calculation and validation; write own plan only; never modify balance or imply approval |
| Pay statement | PayStatements, EmployeeSamples | Gross = Regular + Allowances; Net = Gross - Tax - Benefits; explicit sample employee/currency; no amounts fetched by header/search |
| Share-price card/detail | ShareCloses | Latest close by date; change = latest - previous; percent = change / previous * 100; five sorted sessions drive D3 coordinates, points, labels, table and description |
| Duty contacts | Contacts, Depots, Events | Name/role/desk/bio/related briefing from editable records; no hard-coded contact cards |
| Help and downloads | ServiceDesks, HelpNotes | Own notes, confirmed persistence and redacted/safe plain-text export; no downstream ticket integration |
| Search | Permitted public content from the above lists, plus route metadata | Fresh query generation; no personal bodies/pay amounts; only known route/asset targets; missing/failed sources reported explicitly |
| Setup / Data & definitions | Setup plus actual list/field/item metadata | Actual schema/seed status, operation counts, live source links and read timestamps, not inferred green success |

The two opening totals are explicitly stored aggregate snapshot facts. Five exception
records are not a complete 70-return register and must not be summed to manufacture one.
The illustration is a list-backed opening report, not a connection to an operational TMS.

## 8. Illustrative seed package

One canonical typed schema/seed definition must drive ensures, key resolution, verification
and expected counts. Production readers never import it as a fallback.

| Seed group | Exact initial content / acceptance anchors |
| --- | --- |
| Settings | One ZavaCore edition: 2026-12-02; planning through 2026-12-31; payroll 21 Dec and cutoff 11 Dec at 12:00 in the confirmed company zone; reference guidance |
| Depots / contacts | North / ND and Quay / QD; Imani Cole and Jon Bell as fictional reference duty contacts; exactly one default depot, North |
| Orders | North edition `04`, Bay 2 -> Service Stores; Quay edition `07`, West counter -> Intake Desk; effective 2 Dec 2026 |
| Rota | Six sample assignments: three per depot, 2-4 Dec, with the supplied duties and 06:00/07:00 or 08:00/09:00 starts |
| Notices | Two local-news notices and two depot-specific access notices, with owners and editions |
| Opening snapshots | North 41 received / 38 matched; Quay 29 / 27; captured 2 Dec at 06:00 depot-local time |
| Exceptions / candidates | LC-184 / LN-728 / R-412; LC-219 / LN-733 / R-418; LC-205 / LN-731 / R-415; QC-071 / QL-508 / Q-201; QC-084 / QL-512 / Q-207; three candidates each, one exact match |
| Editorial | Three supplied feature stories, nine supplied bulletins, Samuel Reed's letter, and FS-12 network handover standard; twenty typed section records |
| Events | Eleven records: two local briefings, two featured network events and seven diary sessions; each depot view shows ten total sessions and its first five on home |
| Tools | Rota, manual, equipment, people, returns, leave, return-control; first four have DefaultPinned=true |
| Dining / menus | Two canteens, five menus each for 30 Nov-4 Dec; Wednesday matches source; North plate/soup USD 5.75/2.50, Quay 6.00/2.75 |
| Employee / pay | One fictional Mauricio sample, nine leave days; three completed statements for Sep-Nov 2026, never bound to an actual user's HR identity |
| Service desks | Shift and time desk / People Operations; Shared station support / Field IT, with supplied instructions |
| Closes | ZCOR / USD: 24 Nov 67.35, 25 Nov 66.94, 27 Nov 67.18, 30 Nov 68.12, 1 Dec 67.83 |
| User-owned work | All seven author-scoped lists initially empty; no fabricated notes, receipts, read acknowledgements, prepared slips or agenda entries |
| Setup | One coordinator + 27 owned-list manifest records; app/web/schema/seed identity and confirmed consent |

Reconciliation anchors:

- Business seeds: **114**, spread across 19 populated business lists;
  seven business lists start empty. Setup: **28** rows. Total baseline: **142** rows.
- Newsroom: **12** stories, plus a separate CEO letter and manual standard.
- Opening gap: North **3**, Quay **2**; match notes initially **0**.
- Latest close: **USD 67.83**, prior **68.12**, change **-0.29**, rounded percentage
  **-0.43%**. Change source values and verify line geometry as well as text.
- November sample: regular **3320.00**, allowances **284.50**, tax **657.60**,
  benefits **154.00**, gross **3604.50**, net **2792.90**.
  October net **2772.45**; September net **2742.90**.

Exact baseline counts apply to a clean setup. A resumed setup inserts missing approved
seed keys only and preserves existing values and additional valid user records.
After Ready, deleting a business record never triggers automatic reseeding.

## 9. Automated provisioning and freshness

### No-write inspection and consent

- [ ] Inspect current web identity, authenticated permissions, owned-list markers, setup
  state and schema compatibility without creating or changing anything.
- [ ] Design branded light/dark welcome/consent, permission handoff, progress, failure,
  concurrent-run and recovery views to the same quality as the reference.
- [ ] Consent names the destination web, all 27 lists, 191 custom fields, 114 sample
  business rows and 28 setup rows, persistence, illustrative nature and permission needs.
  Include expandable list/field details and an explicit **Start provisioning** action.
- [ ] A compatible Ready setup goes to fresh reads, never through an automatic seed pass.

### Operation plan

| Stage | Expected work / verification |
| --- | --- |
| Bootstrap after consent | Ensure owned Setup list and its 18 fields; make RecordKey uniqueness effective; safely create/reconcile coordinator and acquire conditional ETag/run-ID lease before domain work |
| List shells | 27 total including Setup, verified by marker, path, GUID and type; no adoption of unrelated same-name lists |
| Fields / relationships | 191 custom fields total; 29 domain lookups plus one Person field; serialize schema changes within each list and read back resolved metadata |
| Constraints / views | 81 required indexed-field definitions, including 21 server unique constraints; 27 useful default views; own-item settings and manifest-based app-write coordination on seven lists; verified versioning and lookup behavior |
| Parent seeds | Settings, Depots, EmployeeSamples, ServiceDesks, Articles, Tools, ShareCloses; then Events before Contacts, since Contacts can reference a briefing |
| Dependent seeds | Orders, Notices, snapshots, rota, dining, payroll and article sections; then exceptions/menus; then receipt candidates; resolve actual parent IDs first |
| Operational manifest | Persist 27 list registry rows alongside the coordinator; each records the owned list GUID and approved schema/seed identity |
| Verify / enter | Read field types/indexes/default views, stable seed keys and relationships; reconcile 114 business + 28 operational baseline rows on a clean site; validate domain anchors and a fresh live read |
| Ready / failure | Conditionally persist Ready and clear only the owned lease after success; on failure preserve completed work, show stage/correlation/retry guidance and release only the owned lease where possible |

Counts describe logical schema/record targets, **not** HTTP request counts. Already-correct
objects count once on resume. Heartbeats, animation frames, retries and elapsed time are
not additional completed work. Compute a real operation graph/denominator; unknown stages
use indeterminate progress rather than an invented percentage.

- [ ] Bootstrap must handle two simultaneous list/field/coordinator creators before
  a lease exists; reconcile conflicts, verify ownership/types and let only the lease winner
  provision domain objects. A losing runner cannot mark the winner Failed.
- [ ] Use a proposed 120-second expiring lease with 30-second heartbeats, conditional
  on run ID/ETag. Heartbeats continue during slow work; stop scheduling writes immediately
  on lost ownership. Recheck ownership before each write/batch and reconcile any request
  already in flight; take over only an expired lease. Test clock-skew assumptions.
- [ ] Keep same-list schema writes serial. Use bounded item batches/concurrency, inspect
  every batch part and honor Retry-After for retryable throttling/service failures.
- [ ] Find missing fields with filtered collections by internal name. Do not mistake
  arbitrary HTTP 400 for absence; handle the known missing-field and verified transient
  schema-race cases specifically. Read back newly or concurrently created fields.
- [ ] Reconcile uncertain creates before retry; preserve user-edited values, IDs and
  versions during interruption/retry. Do not delete/recreate lists to recover.
- [ ] Show actual completed/current/upcoming work, GIF/static alternative, useful errors
  and safe Retry. Closing a tab does not roll back already completed operations.
- [ ] Keep setup state and list-registry records accurate across partial failure.
  Schema damage after Ready requires a separately reviewed repair, not invisible reseeding.

### Freshness contract

- [x] No business-data cache in local/session storage, IndexedDB, service worker, persisted
  query state or runtime fixture fallback. Reuse validated data in memory only.
- [x] Revalidate dependencies on entry after the cooldown, on visible focus/reconnect
  and on idle ticks. Force Refresh rechecks the installation and fetches active data.
- [x] Deduplicate simultaneous checks of the same scope; abort/ignore
  superseded generations and never mix old/new depot records.
- [ ] Use supported no-cache/no-store options and verify actual browser REST traffic.
  Asset caching remains normal; theme-only preference storage is explicitly separate.
- [ ] Compare LastItemUserModifiedDate around multi-list cycles, validate relationships,
  retry a bounded unstable generation and show an explicit consistency error if needed.
  Test a genuine mid-read item edit separately from harmless metadata-only changes.
- [ ] Each dialog/detail has its own generation, read time, loading/error/retry and
  cancellation; focus/visibility refresh targets the active detail while it is open.
  Inspector failure must not skeletonize or replace a healthy dashboard.
- [ ] Use stable skeletons, aria-busy, status announcements and truthful failed-refresh
  indicators. Do not leave an old green "Live" badge after a failed read.
- [x] One visible 60-second scheduler per mounted app. Chart pointer inspection uses the
  current read generation and does not issue one request per pointer move.

## 10. Verification strategy and proposed budgets

### Targets to approve and then measure

Use the authorized target web, supported desktop browser, authenticated session, approved
reference-sized dataset, documented network/device/viewport and no injected failures.
Record cold/warm asset state and all excluded/injected scenarios explicitly.

| Measure | Proposed target / evidence |
| --- | --- |
| Ready startup | p95 <=5s from mounted app to complete fresh home data, over >=20 runs |
| Route / explicit refresh | p95 <=3s for the requested dependency set, over >=20 runs |
| Inspector / statement | p95 <=2s to fresh detail, over >=20 runs; dashboard remains usable |
| Clean setup | <=10 minutes each across three authorized clean setups; stage/request/verified-object counts and throttling reported |
| Resume | No duplicates or overwritten edits; report time for each interruption point rather than inventing one universal resume time |
| Local controls | <=200ms visible feedback for theme/menu/pending state, independent of server completion |
| Responsive layouts | 390x844, 768x1024, 1440x1000, 1920x1080, a short-height desktop, 200% zoom, and actual approved rehearsal dimensions |
| Visual comparison | Locked browser/fonts/viewport; proposed <=1% unapproved differing pixels at per-channel tolerance 16/255, plus human review of every meaningful composition/type/interaction mismatch |
| Package cost | Investigate >10% growth from the accepted measured baseline, any raw JS entry >1 MiB or package >10 MiB; justified exceptions require review |

These are proposals, not measured results. Record misses honestly and agree on remediation;
never hide failures, parallelize unsafe schema mutations, persist cached records or dilute the design
to manufacture a pass. Light and dark require separate approved baselines.

### Focused automated checks

- [ ] Extend existing tests for introduced behavior only; preserve the localized-text
  escaping guarantee while replacing the starter UI.
- [ ] Domain tests: receipt matching/reconciliation, counts vs notebook separation,
  weekday/overlap/balance rules, money rounding, dates/timezones, menus, stock changes
  and empty/invalid data.
- [ ] Repository tests: checked REST responses and batch parts, paging beyond one page,
  no-store options, 403/404/429/5xx/network errors, ETag conflicts and superseded reads.
- [ ] Provisioning tests: no writes before consent, missing-field 400 vs genuine conflict,
  same-list serialization, uncertain creates, two initializers, lease loss/expiry,
  partial seed batches, resume preserving a deliberate user edit and deleted-after-Ready rows.
- [ ] Do not accept a mock generated from the same schema as proof SharePoint supports it.
  Use real service metadata/read-back for that boundary.
- [ ] UI tests: coordinated depot switch, default/unpinned tools, saved reading/agenda,
  edition-specific notice read status, equipment/help preparation, leave add/remove,
  statement show/hide/focus and wrong-depot/stale slip protection.
- [ ] Test live chart mutations: change at least two dated closes coherently and verify
  points/path/scale, latest/change figures, exact table and accessible description.
  Also change snapshot facts/exceptions coherently and verify meter and notebook logic.
- [ ] Keep a plain-container test harness explicitly outside production: same React
  entry, injected contracts, setup/list/dialog/theme states, two independent instances,
  root rerenders/unmount and cleanup. Do not claim this is web-part deployment testing.
- [ ] Browser automation: light/dark, reduced motion, keyboard navigation, real trusted
  Escape and focus restoration, screen-reader semantics, WCAG AA contrast, stable loading,
  responsive bounds, print CSS and valid ICS/text download contents.

### Authorized SharePoint and installed-package checks

- [x] Confirm target beta SPA hosting and supported current-web/context APIs against the
  actual scaffold types and tenant before implementation assumptions become dependencies.
- [ ] Test owner/setup, Contribute/member and read-only accounts; verify own-record access
  through REST and list views, not only hidden UI elements.
- [ ] Execute uninterrupted clean setup, interrupted/resumed setup, concurrent tabs,
  repeat Ready visit and post-Ready source edits/deletions without automatic reseeding.
- [ ] Read back exact list, custom-field, index/unique, lookup/default-view, seed-key and
  business/setup row counts. Prove preserved IDs/Modified/versions and intentional edits.
- [ ] Verify two different hosting webs remain isolated. Live-test writes and cleanup
  require explicit authorization; target exact owned records, preserve unknown edits and
  recycle children before parents only when that cleanup is approved.
- [x] Run the final clean `npm run build` after the last source change. No stale package.
  Inspect actual production archive for identities, hashed bundles, used media/fonts/GIF,
  licenses, duplication and absence of fixtures, local design paths and validation adapters.
- [x] Record aligned versions, package bytes/SHA-256 and JavaScript sizes; compare uploaded
  bytes. Verify CurrentVersionDeployed=true, no catalog error and the actual new JS entry
  returns HTTP 200 with a JavaScript content type.
- [x] Open the real destination `PortableComponent.aspx` SPA, prove which bundle loaded,
  test actual REST reads/writes, viewport bounds, both themes, key flows and accessible
  inspector behavior. Source preview, successful upload and deployment notification do
  not pass this gate.
- [x] Do not change tenant/catalog scripting policy automatically. Preserve correlation
  details on deterministic publication failure; restore an authorized known package only
  through supported catalog history if rollback is approved.

## 11. Implementation phases and dependencies

Each phase stays unchecked until its named evidence exists. Approval of this document
does not check off any implementation.

| Phase | Depends on | Tasks and exit evidence |
| --- | --- | --- |
| P0 - Approving scope | None | Reviewed decisions in section 1, retained UX, data/seed contract, targets and exceptions |
| P1 - Establishing access and foundation | P0 | Authorized web/catalog/accounts, confirmed time zones/assets/fonts, supported SPA types, dependency/bundle baseline and release identities |
| P2 - Building canonical data and setup | P1 | Typed schema/seeds/repositories/calculations, robust consent/lease/provisioning flow and focused tests; authorized real schema/seed read-back |
| P3 - Proving a premium vertical slice | P2 | Branded shell, no-write first use -> consent -> real Ready -> fresh home slice, coordinated depot, both themes, dynamic share-price line and independent live-data inspector; visual and tenant evidence |
| P4 - Completing field operations | P3 | Full two-depot home/manual/rota/notices/return-control/match/equipment/slip/directory/help flows, validation and source edit proofs |
| P5 - Completing employee edition | P3 | Tools/news/reading/events/agenda/ICS/dining/illustrative HR/leave/pay/profile/search/data definitions; all retained controls exercised |
| P6 - Hardening and approving UX | P4, P5 | Concurrency/recovery/freshness/permissions, all theme/responsive/motion/keyboard/print tests, accepted pixels and measured budgets |
| P7 - Building and publishing | P6 | Updated documentation, clean tested package, archive/hash/size audit, authorized publication and actual installed-release smoke test |
| P8 - Rehearsing and handing off | P7 | Installed keynote/business/technical runs, evidence ledger, known limitations, usable populated target and operator handoff |

- [x] P0 approved with authority to proceed independently using the proposed defaults.
- [ ] P1 complete.
- [ ] P2 complete.
- [ ] P3 complete before expanding into the remaining product surfaces.
- [ ] P4 complete.
- [ ] P5 complete.
- [ ] P6 complete.
- [ ] P7 complete.
- [ ] P8 complete.

## 12. Rehearsal, documentation and evidence

### Demonstration journeys

- [ ] **Short keynote, approximately four minutes:** enter installed North desk, identify
  depot/revision, match LC-184 and prove own remainder becomes 2 while published tally stays
  38/41; switch to Quay and see coherent changes; prepare/inspect correct bench slip; switch
  theme and show the live-data source/close history.
- [ ] **Longer business walkthrough, approximately ten minutes:** add the calendar/agenda
  and ICS, saved article/tool pin, dining change, illustrative leave plan/pay statement,
  equipment/help preparation and clear "not submitted/not posted" boundaries.
- [ ] **Technical walkthrough, approximately ten minutes:** thin SPA host and reusable
  React entry, typed lists, explicit provisioning consent/progress, manifest/lease recovery,
  fresh scoped reads, guarded source edit changing chart/table/text, and package evidence.
- [ ] Rehearse first-use provisioning separately from the short keynote; record actual
  duration and reduced-motion behavior. No fake acceleration or progress animation.
- [ ] Rehearse denied permissions and a failed refresh with actionable retry, without
  revealing sample fallback data or destroying a healthy underlying surface.
- [ ] Use only authorized, guarded demonstration edits; restore only the precise changes
  made for the run, preserve unrelated user work and leave the agreed target usable.

### Documentation delivered with implementation

- [x] Update [README](README.md) with objectives, supported setup/build/runtime, current-web
  launch URL, permissions, installation and publication verification.
- [x] Document the approved schema/seed counts, normal list editing, illustrative-data
  boundary, author-scoped access limitations, freshness and no-offline guarantee.
- [x] Document recovery from partial setup, conflict/lease handling, schema damage and
  non-destructive Reset view; no manual list creation as the normal installation path.
- [x] Keep this plan and the installed-release runbook/evidence current. Stop temporary
  helpers and do not claim blocked tenant/package/visual gates have passed.

### Compact evidence ledger

Populate version/hash, environment, operation, expected/actual result, counts/timings and
evidence location as work occurs. Keep fixtures, authenticated source tests and installed
package validation distinct.

| Evidence | Current state | Artifact / environment / result |
| --- | --- | --- |
| Planning source inventory | Inspected | Local supplied HTML/scripts/styles/assets and scaffold; no code execution/build claim |
| Reference rendered inspection | Inspected, partial | Integrated browser: North desktop, Quay 390x844, depot selector and receipt detail; selected depot restored to North; exhaustive screenshots still pending |
| Canonical inventory arithmetic | Verified from compiled schema/seeds | 27 lists; 191 custom fields; corrected 81 index definitions; 29 domain lookups; 114 business + 28 setup rows; no seed-count mismatches; not SharePoint read-back |
| Plan / intentional differences | Implementation authorized | User subsequently requested autonomous creation/testing and progress tracking; defaults adopted, external gates retained |
| Tenant/auth/beta SPA | Verified for the selected test web | User authenticated in browser; real SPA and current-web REST work on spatest2; other-account permission tests remain open |
| Font/media clearance and dark baseline | Pending | No redistribution or visual approval claim |
| Unit/protocol/UI tests | Passed locally | Corrected clean Heft run: 120 passed, zero failed; source compilation/lint zero errors, 20 non-blocking lint warnings |
| Browser journeys | Passed with isolated fixtures | 11 Edge journeys, 89 reachable URLs exhausted; latest regression run 32.1s |
| Live provisioning / resume / read-back | Passed via supported local debugging | 27 lists / 191 fields / 81 indexes / 21 unique constraints; initial 114+28 rows; Ready 468/468, lease cleared; private insert/read-back and no-write repeat entry passed |
| Production package | Built and inspected | Version 1.0.1 / 1.0.1.0; 507,881 bytes; current SHA-256 in the live-validation section; required assets/licenses present, no duplicate media or fixture markers |
| Publication / installed loaded hash | Not published | Existing catalog was not changed; corrected debug source is validated, not an installed 1.0.1 release |
| Accessibility / keynote acceptance | Pending | Separate installed-release gates |

## 13. Initial UX review handoff and local evidence - 13 December 2026

### Ready for review

- [x] Faithful two-depot shell, drawings/ticket, binder, news photography, menus and
  employee edition, with a designed dark companion and the licensed display font.
- [x] All retained navigation nodes resolve real experiences. Automated graph traversal
  checks exhaustion, not just an arbitrary number of successful links.
- [x] Wrong/right receipt matching and published-tally separation; per-depot slip
  preparation/current-copy protection; equipment/help notes and source links.
- [x] Tool pin/unpin, saved reading, cross-depot agenda and a downloaded calendar file
  with verified original North briefing title and UTC start/end.
- [x] Leave save/overlap/remove, explicit sample-pay viewing, period-change clearing and
  Hide, plus working mouse/keyboard search through route metadata and editorial sections.
- [x] Dynamic closing-price geometry/table/figures, independent data inspector,
  trusted Escape/focus return, theme continuity and mobile width checks.
- [x] Consent, read-only owner handoff, injected read failure and safe Retry demonstrated
  in the explicitly labeled fixture harness.
- [x] Desktop light/dark, mobile and reduced-motion setup screenshots captured in the
  [browser report](playwright-report/index.html). Reference and implementation were also
  inspected in Edge at 1440x1000 with reference lazy-loaded images fully loaded.
- [x] Final source integration fixed and regression-tested one cross-layer issue:
  slip preparation and repository verification now share the exact ETag-plus-Modified
  `sourceVersion` contract. Search has a real pointer-operable submit action and indexes
  article section text, not just card headlines.

### Review commands

```powershell
npm run preview
npm run test:ux
```

Open **http://127.0.0.1:4322**. The first command is unnecessary while the current
review server is still running. `?setup=1` demonstrates first use;
`?role=reader&setup=1` demonstrates the owner handoff.

The toolbar deliberately identifies fixture-only fault/value controls. The application
Reset view never restores or deletes business data. A full browser reload resets only
the isolated in-memory review harness, not a production SharePoint installation.

### Initial built artifact (superseded by the 14 December correction above)

- Package: [depotportal.sppkg](sharepoint/solution/depotportal.sppkg).
- Version: component/npm **1.0.0**, solution/feature **1.0.0.0**.
- Package bytes: **506,416**.
- SHA-256: `9E08844412C269A37CAB54B2691255360679AD252F0065A045C6EAFBC3E7D5A3`.
- Production JavaScript: **525,293 bytes**, one entry:
  `depot-portal-single-page-application_e3082f876f6813b88018.js`.
- Archive inspection: original component/solution/feature identities present; local fonts,
  GIF/static alternative, used imagery and license notices included; no duplicate media,
  preview fixture markers, localhost review dependency or local design-folder reference.
- Both agreed package/entry size thresholds pass. This is the first measured release
  baseline, not a claim of comparison to an earlier approved artifact.
- Standalone fixture build also passes type-check/lint/build; its minified JS is approximately
  591 kB. Vite reports the >500 kB advisory and ignored client-module directives from
  Fluent packages; the harness is client-only and separate from the SPFx archive.

Evidence: final Heft/package logs, package inspection and paired reference screenshots
are retained in this session's files. Reproducible browser results/screenshots are in
[playwright-report](playwright-report/index.html); unit results are under `jest-output`.
The 20 build lint warnings are predominantly explicit fire-and-forget event statements
and platform-required null types; they were not reported as zero warnings.

### Explicitly still open

- [ ] Authenticate and name the authorized destination web/catalog; verify beta SPA
  availability and supported regional settings there.
- [ ] Run actual first-use SharePoint provisioning, clean/resume/concurrent tests,
  regional date/field/default-view read-back and least-privileged account checks.
- [ ] Publish and verify the actual installed package/new asset, host bounds and live
  list mutations. No site/list writes or catalog deployment occurred in this session.
- [ ] Measure proposed real-service startup/setup/refresh budgets. Fixture timings cannot
  pass them.
- [ ] User visual sign-off, full accessibility/screen-reader review, public asset clearance
  and installed keynote rehearsal. No <=1% pixel-difference claim is made; licensed font,
  required disclosure/status additions and the dark companion need visual acceptance.
- [ ] Resolve the recorded dependency advisories within a supported SPFx release path.

The initial local UX evidence remains historical. The 14 December live-validation
section above supersedes its authentication/provisioning blockers and artifact hash;
publication, other-account permissions and final approval are still separate gates.
