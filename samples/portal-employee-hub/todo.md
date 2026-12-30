# MS Employee Hub - plan and progress tracker

This is the single source of truth for scope, progress, validation evidence and remaining work, mapped to the commitments in [README.md](./README.md).

**Status legend:** `- [ ]` means open work; `- [x]` means completed work backed by the named evidence. Add **IN PROGRESS** to the active slice or **BLOCKED: reason** to an open prerequisite. Local fixture validation never completes an authenticated or installed acceptance gate.

> **Progress (latest) - 29 December 2026: 1.0.4 / 1.0.4.0 ready for deployment testing.** All 16 destinations were exercised without samples. Clean build and archive audit passed, with 42 unit/service tests and 30 Edge journeys. No tenant changes. Previous connected-host results below are historical.

## December 29 - GitHub sample preparation

- [x] Added [gallery metadata](assets/sample.json), nine local fixture screenshots, three timed walkthroughs and a [publication guide](docs/publishing.md). `npm run gallery:capture` and `npm run gallery:check` passed. No production code or tenant changes.
- [ ] **BLOCKED: publishing destination not yet confirmed.** Confirm the proposed repository, branch, folder, author and gallery classification before submission. Review redistribution rights and verify public links after the move.

## December 29 - empty workspace and device parity

- [x] Exercise every scenario without examples. Replace empty controls and misleading metrics with contextual creation paths and reader guidance.
- [x] [Empty workspace journeys](./tests/experience.spec.ts): navigate all 16 sections at 320x640 without writes, create a first service, preserve the draft at 844x390, reopen and edit at 768x1024. Create and reopen workplace, device, catalog, closing price and learning records on desktop. Browser emulation, not physical-device or production proof.
- [x] [Release evidence](./release-evidence.json): 1,295,441 bytes, SHA-256 `5ad3405273de4e092fb5fe8a94c9a1c6e5954cfdb79cb691e520be34c47b845a`, 625,004 raw JavaScript bytes. Verified the saved package hash after the clean build.

## December 29 - updated SPA rules

> **Previous release - 29 December 2026:** 1.0.3 / 1.0.3.0 passed 42 tests and 28 Edge journeys.

- [x] Per-mount verified snapshots, grouped GUID/count/user-modified checks, local filters, 15s cooldown, 60s visible polling, scoped detail and write reconciliation, force Refresh. [Browser checks](./tests/experience.spec.ts) measured zero warm navigation/filter calls, one unchanged idle probe, zero offline probes, one coalesced return check and only News rows reloaded for a News change.
- [x] Restore-first inspection on cold, background and manual checks. All 13 lists are required. Setup, Devices, Catalog and Requests are configuration/parents; Messages and Decisions carry history; preferences reference content by key. Only independent EH_Market allows a confirmed, owner-reviewed empty replacement. Missing configuration, denied access, cancellation, restoration and empty replacement exercised with fixtures.
- [x] Empty setup by default; 91 shared examples only by explicit selection. Later owner preview, assignment shuffle, cancel and retry keep a frozen in-memory batch until reload. Verified at 390x844 with touch, including creation, reopening and editing of a request.
- [x] Clean production build and archive audit, 31.4s build/test + 0.8s packaging. [Release evidence](./release-evidence.json): 1,293,133 bytes, SHA-256 `8350ff3f5f61aee170eeb409bb0ad841cfb4164b80c35fa79e186cc9f45e84d5`, one 615,494-byte JavaScript entry.
- [ ] **BLOCKED: authorized tenant validation** - verify installed traffic, service permissions, real setup timing and recovery on a designated test site. Physical iOS/Android picker, keyboard, rotation and safe-area checks remain separate from Edge emulation.

## Dark-mode host gutter follow-up

- [x] Inspect the normal review URL in the real SharePoint host: the white strip is empty `#sp-appBar`, width 47px, background `rgb(243, 242, 241)`; the app starts at x=47. The page loads the published `6ef7e47bfdd6b5067fea` entry, not localhost.
- [x] Add an optional viewport-only shell-background callback and a lifetime-scoped SPA adapter. Theme only the empty reserved gutter; never hide/resize chrome, modify body styles or hard-code a compensating offset. The app-owned viewport keeps its scroll area inside the host.
- [x] Verify light/dark transitions, populated-chrome protection, restoration/disposal, container isolation and unchanged layout in five focused unit tests and two browser journeys.
- [x] Verify corrected source in the authenticated SharePoint host through supported local debugging, without temporary DOM/CSS patches. App/gutter backgrounds match in light `rgb(251, 250, 247)` and dark `rgb(23, 27, 40)`; the gutter stays 47px wide and the app stays x=47/y=0. At a verified 1709x1249 viewport, app height/document scroll height are 1249 and content scrolls inside the app; the gutter remains dark after scrolling 900px.
- [x] Produce version 1.0.2 / solution 1.0.2.0 with 40 passing tests, 23 passing Edge journeys, clean build/lint and archive audit. Package/entry hashes are generated in [release-evidence.json](./release-evidence.json).

### Browser tab titles

- [x] Update the SPA tab title on workspace/scenario navigation, search and setup states, using the owning document and restoring the host title on disposal.
- [x] Verify container instances leave the host title untouched, navigation/title transitions, theme stability and lifecycle ownership in three unit tests and three browser journeys.
- [x] Confirm actual signed-in host titles for Home, HRWeb, Benefits, TechWeb, My requests and Search, then return to Home in dark mode. Source-loaded proof uses localhost:4323; no catalog or domain-data writes were performed.

### Presentation release evidence

- Package: [ms-employee-hub-spa.sppkg](./sharepoint/solution/ms-employee-hub-spa.sppkg), version **1.0.2** / solution **1.0.2.0**, **1,286,325 bytes**, SHA-256 `de58cc6777aa3ce401956b08dda9c598225cedd44867f51e1d85fb83ef1b4dd3`.
- Production entry: `ms-employee-hub-single-page-application_ed80f20c1dae99802591.js`, **588,521 bytes**, SHA-256 `1f3104a96e7e6079b3f8b207160df5a305be1f7cbc4a5e14b1ceb0a856af04eb`. All GUIDs are unchanged; no duplicate media or size-budget exception.
- Validation: clean `npm run build` (40 passing tests, zero lint warnings and archive audit) and full `npm run test:visual` (23/23 passing journeys). The former 1.0.1 results below are retained as historical evidence, not the current release totals.
- Connected-host evidence: `presentation-native-validation.json` in this session's evidence folder. Trusted HTTPS served the solution's own debug scripts; an expired first-party sign-in redirect was resolved by normal navigation after operator sign-in, without clearing authentication or relaxing protections. Interaction auditing observed no non-GET domain requests.
- The normal non-debug review page was observed loading the preceding `6ef7e47bfdd6b5067fea` catalog entry. Do not claim that normal URL contains this update until version 1.0.2 is published and its new entry is verified in a fresh non-debug page.
- Publication approval was requested but the operator was unavailable; the conservative package-only option was retained. No catalog, permission or business-data mutation was performed. Temporary HTTPS hosting is stopped and the persisted package still matches the recorded bytes/hash; exactly one `.sppkg` remains.

## Historical Depot learnings - 1.0.1 finalization follow-up

- [x] Copy the latest complete `agentic-creation-rules-spa.md` from Depot Dispatch and verify identical content. SHA-256: `B160429358BE6296A90D2109A1B4F4CE4C89A56100011CD4C25F048034B4000F`.
- [x] Keep annotation-free JSON-light writes, but request minimal-metadata responses carrying real opaque ETags. Strict transport/fixture regressions omit ETags for no-metadata responses. A denied create can no longer be turned into success by reading an existing row.
- [x] Verify every owned list, canonical field/type/precision/index/unique/lookup/choice, default view and protected-list settings on Ready entry. Use 13 filtered full field collections plus the initial Setup presence check, with at most four parallel read-only verifiers. Owners also recheck protected role bindings; other-account enforcement remains a separate live gate.
- [x] Bound readiness at 30 seconds with cancellation and useful retry; bound complete REST responses, including stalled bodies, at 60 seconds. Unit/browser regressions prove cancellation and zero setup writes on readiness timeout.
- [x] Renew the 180-second setup lease independently every 20 seconds using server-adjusted time; retain a two-second takeover grace. Await pending heartbeats before Ready/failure cleanup, preserve the original error if cleanup also fails, and never fail/release a foreign run. Focused slow-operation/ownership-loss tests pass.
- [x] Key render generations by the requested surface as well as dependencies. A React regression proves a new surface never receives the previous generation. Repeated modal close/reopen, trusted Escape/focus and local detail errors pass.
- [x] Apply site-regional date-only serialization: local noon -> UTC -> the same civil date, including west/east offsets and DST. Adapt host/fixture contracts, fresh overlap validation and repository read/write/reconciliation; preserve schema and existing rows.
- [x] Exercise every Home/HRWeb/TechWeb scenario and retained workflow branches; all 18 Edge journeys pass, including all 16 scenarios, image decoding, light/dark serious/critical Axe checks, mobile/tablet/desktop, keynote and short-height focus, ICS/CSV, interrupted resume and two initializers.
- [x] Clean production build and archive/license/fixture-leak audit pass. npm/component 1.0.1 and solution/feature 1.0.1.0 retain all GUIDs. Dependency audit remains production 0 / development 48; no incompatible forced fix was applied.
- [x] Update this ledger and README with exact release hashes, observed results and collision-safe deployment instructions.
- [x] Complete read-only first-use validation of the corrected candidate in the actual SharePoint host. Used the normal debug-script prompt and trusted loopback HTTPS on port 4323; current user/site-region reads and inspection reach the real consent screen without alerts. Actual hub requests use minimal metadata and remain GET-only. SharePoint's three bootstrap GetClientSideComponents POSTs read component metadata, not domain records.
- [x] Native host consent shows 13 lists / 96 fields / 91 illustrative rows plus one setup row, decodes its artwork, supports both themes and fits available host width at 390px/1024px/1440px. The SharePoint app-bar reservation is retained; no global chrome/body patch was applied. A screenshot-tool viewport reset was detected and excluded from mobile pixel claims; a dimension-verified 1024px capture and fixture screenshots were inspected.
The earlier Depot site's destination-write, setup, persistence and permission checks remain Phase 8 gates. Start provisioning was deliberately not clicked there and that inspected web had zero EH_ lists; this does not describe the separately supplied `spatesthub` review web.

### Prior 1.0.1 release and catalog evidence

- Single build/deployment output: [ms-employee-hub-spa.sppkg](./sharepoint/solution/ms-employee-hub-spa.sppkg). Package cleanup on 14 December replaces the two-file workaround: Heft now writes directly to this stable filename and the audit no longer copies it. The obsolete, verified-identical `ms-employee-hub.sppkg` is removed.
- Current package size and SHA-256 are generated in [release-evidence.json](./release-evidence.json). Retain the single SPA catalog filename for later upgrades.
- Cleanup verification: clean build/tests/archive audit pass; exactly one `.sppkg` remains and its bytes/hash match release evidence. Log: `ehub-single-package-build.log`.
- Production entry: `ms-employee-hub-single-page-application_6ef7e47bfdd6b5067fea.js`, **586,119 bytes**, SHA-256 `948dacbd6c5b62a6401382ebf9a82725b3f30635e7fe0897e157437886e69ff8`.
- Zero duplicate media; packaged motion/static setup assets and notices verified. JavaScript growth from the accepted 576,056-byte baseline is about 1.75%; no size-budget exception is needed.
- Read-only inspection of the known `spatest2` web found zero `EH_` lists. Its catalog's similarly named package is **1.0.0.8 / product b847948b-8a9b-4483-b335-a6343eeb1760**, with Copilot/web-part bundles and no SPA component. This is not our product **b2959440-8678-4d59-ac6d-538e0f84dd39**. The normal f9c26fef SPA URL consequently cannot load yet. Do not repair that by changing IDs, replacing the legacy package or relaxing tenant policy.
- Build evidence: `ehub-final-build.log`; browser evidence: `ehub-full-ux.log`, `ehub-final-provisioning-ux.log` and `ehub-final-navigation-ux.log`; audit JSONs are in this session's evidence folder. Navigation assertions verify each exact level-1 destination title, and decoding covers HTML and SVG image references. Browser workflows use isolated fixtures, not tenant data.
- The temporary HTTPS host-validation server is stopped. No tenant list/data mutation, catalog replacement, Graph grant or tenant-policy change was performed. Production advisories remain zero; the 48 development-tool advisories are documented, not suppressed.

The existing authenticated Depot browser may be used for read-only inspection of the known test environment. No catalog upload, Graph permission approval, tenant-policy change, destructive reset or broader destination is implied. Record real-service and installed-package evidence separately from local fixtures; do not claim a tenant gate passed without its actual evidence.

## Approval and product contract

The plan was approved on 14 December 2026 before implementation. Final visual approval and authorization for tenant writes remain separate Phase 8 gates.

Build a single, reusable React application hosted by the generated SPFx SPA. The primary navigation is **Home | HRWeb | TechWeb**; scenario navigation sits immediately below it. Reproduce the Microsoft reference's expressive typography, human collage, soft blue/lavender/sunlight palette, editorial composition, and generous whitespace. Add an intentionally designed dark companion. No gallery, Business workspace, Copilot tools, Teams packages, web part, or separate production server.

### References

| Source | Reuse |
| --- | --- |
| `Q:\solution designs\SPA brainstorm\src\experiences\company` | Hero/collage, personal rail, newsroom, workplaces, events, company-share chart, readers |
| `Q:\solution designs\SPA brainstorm\src\experiences\hr-web` | Human-first landing, learning, benefits/career/workplace/pay guidance, time-away planner, HR intake |
| `Q:\solution designs\SPA brainstorm\src\experiences\tech-web` | Personal support, device illustrations, service health, equipment intake, manager reporting |
| `Q:\solution designs\SPA brainstorm\src\experiences\microsoft-shared` | Shared visual language and hierarchy |
| `spfx-copilot-components/samples/ms-employee-hub/src/shared` reference implementation | Suitable React compositions, device artwork, navigation, request/conversation patterns |

Inspect rendered references and implementation in the same browser/viewport. Assets must be copied into this solution, never loaded from a reference folder at runtime. Preserve supplied provenance/licenses; external distribution rights remain an operator sign-off.

### Intentional differences and safety

- Replace fixed Alex/date/browser-storage fixtures with the signed-in user, Graph profile photo, current local date, and live current-web SharePoint reads.
- First-use content is explicitly illustrative, anchored to provisioning time, and remains editable in normal SharePoint lists.
- Pay/benefits guidance and company-share illustrations are not HRIS/payroll/stock-plan integrations. Do not store real medical, banking, salary, or confidential employee data in this demo.
- Requests/conversations are non-confidential demonstration records visible according to site/list permissions, not a private enterprise case system. Explain this in intake and deployment guidance.
- SharePoint permissions are authoritative. Manager decisions use an application-owned, owner-write/member-read decision list; client-side navigation is not an authorization boundary.
- Calendar download creates an ICS file, not event registration or a Graph calendar write.
- No fabricated market feed, device diagnostics, messages, notifications, LMS certification, absence approval, AI answers, or order fulfillment.
- No automatic destructive reset, reseeding on later visits, tenant security-policy changes, or automatic deployment.
- Consolidate saved stories/guides/events in one shared Saved destination. Keep private employee financial values in their authoritative systems; the HR rewards surface provides editable guidance rather than fabricated personal balances.
- Component exception verified during implementation: use native modal `dialog` with Fluent controls and scoped Tab wrapping. The Fluent multi-stage dialog retained `aria-hidden` on the application after saving/unmounting; native modality fixes this without global document patches. Escape, dirty guards, focus containment and restoration pass browser tests.

## Supported foundation and dependencies

- Preserve SPFx **1.25.0-beta.0-61102155**, React/ReactDOM **18.3.1**, TypeScript **5.8.x**, Heft rig and existing aliases/localization.
- Preserve component `f9c26fef-fe29-46c0-9f3a-6b9e2731023f`, solution `b2959440-8678-4d59-ac6d-538e0f84dd39`, and feature `a23f9bd8-a8a1-460f-8d71-82211fdf08f9`. The single canonical package path is `sharepoint\solution\ms-employee-hub-spa.sppkg`, consolidated at the user's request on 14 December.
- Align npm/component version and solution/feature version for the release.
- Add only matching `@microsoft/sp-http`, Fluent UI v9/icons/Griffel, focused D3 scale/shape modules/types, and development-only visual/test tooling where needed.
- SPA adapter resolves web/user/permissions/SPHttpClient/Graph factory from supported installed types. React receives narrow typed transport, site/user, owner-document and optional route/layout contracts, never SPFx context.
- Graph `User.Read` requires tenant API approval when not already granted. A missing photo uses truthful initials; permission/network failures are visible, not silently swallowed.

## Pages and control/dialog contracts

| Workspace | Scenario navigation | Working interactions |
| --- | --- | --- |
| Home | Today; News & stories; Around the world; Events; Saved | Featured story, topic filtering/search, bookmark, reader, editable news, office selection/detail, event detail/ICS, event create/edit, dated company-share chart/table |
| HRWeb | For you; Benefits; Career; Workplace resources; Pay, stock, & rewards; My HR requests | Learning/guide readers and persisted review actions, non-sensitive time-away planning with weekday/overlap validation, support create/edit/conversation, resource create/edit, privacy-conscious guidance |
| TechWeb | My day; My requests; Devices & apps; Service health; Manager view | Support create/edit/submit/reply/resolve/reopen; device/guide/service detail; equipment request/cancel; owner-authorized decisions with notes; period/status reporting and exact tables/CSV |
| Shared | Primary navigation; scoped search; theme; refresh; profile; Data & lists | Current date, Graph image, loading/empty/error/retry, source-list links/read timestamps, accessible dialogs, unsaved-change protection, responsive layouts |

Forms have labeled fields, inline validation, useful context, pending state, explicit server errors, ETag conflict recovery, success receipts and persistent read-back. Never claim submission succeeded before SharePoint confirms it.

## Canonical data model

All lists are deterministic application-owned generic lists in the hosting web. Every list has a unique indexed text `SeedKey` and normal SharePoint Title/ID/Created/Modified/Author/Editor fields. Body/description fields contain plain text, not executable HTML or serialized domain records. Indexed text emails identify the signed-in reader; immutable SharePoint Author records the writer. Lookups use real list/item IDs resolved at provisioning time.

| List | Custom fields in addition to SeedKey | Initial rows |
| --- | --- | ---: |
| EH_News | Workspace Choice; Category Text; Summary Note; Body Note; Published DateTime; Expires DateTime; ImageKey Text; ContentOwner Text; ReadMinutes Number; Featured Boolean | 10 |
| EH_Events | Workspace Choice; Category Text; Summary Note; Body Note; Starts DateTime; Ends DateTime; Location Text; Capacity Number | 6 |
| EH_Offices | Country Text; Summary Note; MapX Number; MapY Number | 4 |
| EH_Resources | Workspace Choice; Category Text; Summary Note; Body Note; ImageKey Text; ReadMinutes Number; Due DateTime | 14 |
| EH_Services | Status Choice; Summary Note; Updated DateTime | 4 |
| EH_Devices | Kind Choice; Summary Note; AssetTag Text; OperatingSystem Text; Status Choice; Checked DateTime; Refresh DateTime; Battery Number; OwnerEmail Text; Location Text | 3 |
| EH_Catalog | Kind Choice; Summary Note; Cost Currency; CurrencyCode Text; LeadDays Number | 4 |
| EH_Requests | Workspace Choice; Category Text; Description Note; Status Choice; Priority Choice; RequesterEmail Text; Requested DateTime; Resolved DateTime; Assignee Text; Device Lookup; CatalogItem Lookup; Starts DateTime; Ends DateTime; Days Number; DecisionNote Note; Location Text | 12 |
| EH_Messages | Request Lookup; Body Note; Sent DateTime | 12 |
| EH_Decisions | Request Lookup; Outcome Choice; Note Note; Decided DateTime | 0 |
| EH_Preferences | ReaderEmail Text; Kind Choice; ResourceKey Text; Value Text | 0 |
| EH_Market | Observed DateTime; Close Currency; CurrencyCode Text | 22 |
| EH_Setup | SchemaVersion Number; SeedVersion Number; Status Choice; RunId Text; LeaseExpires DateTime; Stage Text | 1 operational |

Current totals: **13 lists, 96 custom fields, 0 initial business rows by default (91 with samples), 1 setup row**. The table shows the optional example volumes. All optional lookup/date fields remain nullable. Currency uses actual USD values, two decimals; map coordinates and battery use percentage points in 0..100; Days and counts are nonnegative integers; Number precision never exceeds five decimals.

Default views expose all custom fields. Query fields (workspace, requester/reader, status, dates and relationship lookups) are indexed. Choice values and transition rules come from the canonical model. New records use collision-resistant stable keys, not item IDs. Preference keys are deterministic per reader/action/resource.

Seed parent lists before requests and requests before messages. Dates use one captured provisioning clock: news recently published, future events/course due dates/device refresh dates, historic request/reporting/market dates, coherent message chronology. Do not include static 2026 presentation dates.

### Dependency/calculation matrix

| Surface | Fresh source dependencies | Derivation |
| --- | --- | --- |
| Home editorial/reader | News; Preferences for bookmarks | Published/non-expired selection, topic/search results |
| Personal next steps | Resources; Requests; Preferences | Unreviewed learning and current reader's open requests |
| World view/detail | Offices; Preferences | Selected office and coordinates |
| Events/detail | Events; Preferences | Upcoming chronology, saved state, UTC ICS |
| Share illustration | Market | Latest close, period delta/percentage, D3 line, exact table |
| HR learning/benefits | Resources; Preferences | Reviewed assignment count/progress, due dates |
| Time-away plan | Requests | Weekdays, overlap, requested totals; not an authoritative leave balance |
| Request/conversation | Requests; Messages; Devices/Catalog as relevant; Decisions for equipment | Specific ETag writes, chronological thread, permitted actions |
| Service/device/catalog | Services; Devices; Catalog; Resources | Live status/detail/cost/lead-time, not telemetry |
| Manager reporting | Requests; Decisions | Received/resolved counts, weighted resolution time, period buckets, D3 chart and exact CSV/table |

## First use and safe provisioning

States: inspecting -> consent/access required -> acquiring lease -> list shells -> serialized fields/indexes/lookups/views -> missing seed rows -> verifying -> Ready; failure retains completed work and offers safe retry.

- Read-only readiness/permissions inspection on mount; **zero writes before Start provisioning**.
- Consent names the actual web, lists/counts, illustrative origin, permission changes and persistence.
- Branded setup view, bundled GIF/static alternative, real stage/count progress, reduced-motion support.
- Bootstrap/verify owned setup list; acquire run-ID/ETag lease before domain work. Heartbeat; losing initializer cannot mark another run failed or clear its lease.
- Verify ownership markers, existing field types/uniqueness/indexes/lookup IDs; stop on conflicts. Serialize same-list schema mutations.
- Conditional writes, unique stable keys, bounded Retry-After throttling, reconcile uncertain creates, paging, safe interrupted resume.
- Seed only missing keys before Ready; preserve user edits. Never reinsert intentionally deleted business records after Ready.
- Verify schema, keys/expected initial counts/relationships and fresh mapped data before persisting Ready.
- Proposed performance budgets, not claims: warm first read <=5 s, normal refresh <=3 s, clean setup <=120 s on the approved tenant. Record measurements; preserve correctness if missed.

## Freshness, isolation and accessibility

- No localStorage/sessionStorage/IndexedDB/business snapshot fallback. Theme stays in component state.
- Superseded December 29: use SPA-5 memory snapshots and version checks; actual HTTP requests remain no-store.
- Independent detail generation/cancellation/error state; do not replace a healthy dashboard with detail skeletons.
- Compare LastItemUserModifiedDate before/after coherent multi-list reads; reject/retry genuine mid-read changes, not schema-only noise.
- Page through next links restricted to the current web. Check every REST response and expose status/correlation IDs.
- Theme/provider/Griffel/portal/focus use the owning document. Preserve one React root and dispose listeners, timers, URLs, pending reads.
- Semantic navigation/headings, skip link, live progress/error announcements, AA contrast, keyboard focus/Escape/restore, exact chart tables.
- Validate 390px mobile, 768px tablet, 1440px desktop, 1920x1080 keynote, short-height and 200% zoom, both themes/motion modes, and two independent container instances.

## Approach & sequencing

Reference/plan approval -> reusable foundation and vertical slice -> Home -> HRWeb -> TechWeb -> local hardening -> audited release candidate -> authorized installed acceptance. Complete the named evidence before checking an item; external prerequisites do not erase completed local work.

## Phase 1 - Reference and plan approval

### Approved scope

- [x] Read the active SPA creation rules and inspect source/rendered references for Home, HRWeb and TechWeb, including media provenance.
- [x] Obtain plan approval before dependency installation and implementation (14 December 2026; approval recorded in the evidence ledger).

## Phase 2 - Foundation and local vertical slice

### Implementation and local validation

- [x] Preserve the supported scaffold, IDs and persistent React root; complete narrow host contracts, SPHttpClient/Graph adapters, canonical schema/seed, safe consent/setup, shell/themes, dynamic share chart and independent story dialog.
- [x] Validate the local foundation with [domain tests](./src/tests/Domain.test.ts), [REST tests](./src/tests/Repository.test.ts) and [fixture browser journeys](./tests/experience.spec.ts). Authenticated tenant proof remains in Phase 8.

## Phase 3 - Home

### Implemented experience

- [x] Complete newsroom/search/interests/bookmarks, workplaces, event readers/ICS, news/event editing and the derived personal rail; local browser journeys and screenshots are recorded in the evidence ledger.

## Phase 4 - HRWeb

### Implemented experience

- [x] Complete resources/learning/review, rewards guidance, non-sensitive time-away planning and request creation/editing/conversation workflows; local weekday/overlap and read-back journeys pass.

## Phase 5 - TechWeb

### Implemented experience

- [x] Complete tickets/conversations/status processing, devices/catalog/services, equipment requests/cancellation, protected owner decisions, dynamic reports/exact tables/CSV; local journeys pass.

## Phase 6 - Local hardening

### Behavior, accessibility and isolation

- [x] Validate fixture concurrency/resume/preserved edits, independent REST paging/errors/ETags/throttling/coherent reads, local error recovery, dialog focus/draft guards and independent instances/disposal.
- [x] Validate responsive light/dark layouts, changed-record charts, reduced-motion static art, keynote dimensions and short-height form focus; see the evidence ledger and [browser tests](./tests/experience.spec.ts). Actual host bounds, browser zoom and screen-reader acceptance remain in Phase 8.

The app has in-memory navigation only; no external route/history contract is claimed.

## Phase 7 - Release candidate

### Build and package evidence

- [x] Complete the clean production compile/lint/test/package and archive audit with zero lint warnings; the current presentation release passes 40 tests and 23 Edge browser journeys.
- [x] Record stable identities, version, exact bytes/SHA-256, hashed entry, asset cost, notices and duplicate-media checks in [release-evidence.json](./release-evidence.json) and the evidence ledger below. No Git repository or commit was created.

## Phase 8 - Authorized deployment and installed acceptance

### External prerequisite

- [ ] **BLOCKED: publication of update 1.0.2 and any new tenant-data writes have not been explicitly authorized.** The supplied `spatesthub` URL was observed loading this SPA's preceding published entry; this follow-up verified new source only through connected debugging. The older Depot test web/catalog findings concern a different destination and legacy product. Obtain approval before updating the catalog or tenant data, then verify the new installed entry.

### Installed validation after authorization

- [ ] Approve Graph User.Read and verify actual signed-in photo/error behavior.
- [ ] Publish and verify current deployed version, exact bytes/hash and new entry response.
- [ ] Run real first-use setup and read back 13 lists / 96 custom fields / 91 business rows / 1 setup record, including indexes, required/precision metadata, default views, keys, permissions and lookups.
- [ ] Prove actual owner/member enforcement and real 403/412/429/network behavior.
- [ ] Prove interrupted/concurrent setup preserves user edits and completed records with actual Modified/version evidence.
- [ ] Verify list edits affect every dependent surface, real no-store network traffic and mid-read change handling.
- [ ] Measure proposed startup/refresh/setup budgets in the destination tenant.
- [ ] Validate installed viewport bounds, 200% browser zoom, screen-reader behavior and final keynote appearance; obtain final visual and supplied-media distribution approval.

## Deferred - Authenticated API and installed integration

The SharePoint REST and Graph adapters are implemented; live integration is not being replaced by fixtures. Only the authenticated service, permission, publication and installed-host proofs are deferred to Phase 8. Local fixture workflows do not establish SharePoint-service or installed-package proof. Demo requests are not confidential HR/ITSM cases, and no payroll, absence approval, orders or notifications are performed.

## Docs & cleanup

- [x] Update [README.md](./README.md) with deployment, permissions, editing, freshness, recovery, dependency-advisory and keynote guidance.
- [x] Bundle production dependency license texts, disclose upstream declarations and expose attributions in Data & lists.
- [x] Verify the persisted package bytes/SHA-256 and stop temporary reference/app preview servers; evidence is recorded below.
- [x] ~~Maintain a separate companion progress tracker.~~ **Superseded 14 December 2026:** merge its completed work, release details, boundaries and remaining acceptance into this file, remove the duplicate tracker and update documentation links.

## Test strategy

Focused pure/domain/service tests: provisioning-relative dates/counts/relationships, validation/weekday/overlap, ICS escaping, chart geometry under changed facts, transport response/error/pagination, fresh read coherence, missing-field filtered lookup, conflicting schema, unique-key/ETag lease race, interrupted seed preservation, denied permissions and throttling. React tests: no-write consent, independent detail loading/retry, current user/date, theme without remount, focus/Escape/unsaved drafts, host portability/lifecycle. Local visual fixtures are development-only and excluded from production.

## Tenant prerequisites and final rehearsal

An authorized SharePoint Online tenant must support the scaffold's beta SPA runtime. Destination site owner needs Manage Lists for first setup and application-owned permission configuration; members need normal item rights. Approve Graph User.Read and verify catalog scripting/publication policy without changing it automatically.

Rehearsal: open supported PortableComponent URL -> inspect/consent -> provision/read back -> Home story and changed chart -> save/download event -> HR learning/request/plan -> Tech submit/reply/resolve/reopen -> equipment/owner decision -> edit normal list -> Refresh and verify dependent UX -> dark/mobile/keyboard -> repeat visit with no reseeding.

## Evidence ledger

| Gate | Environment/artifact | Actual result | Remaining boundary |
| --- | --- | --- | --- |
| Source discovery | Local scaffold + both supplied references | Active rules/reference sources and rendered Home/HRWeb/TechWeb inspected; Node 26.13.0 satisfies scaffold range | Final human comparison/distribution sign-off |
| Plan approval | User approval, 14 December 2026 | "Plan looks solid - let's start creation and build the solution all up as planned." | Deployment still requires a destination/authorization |
| Version control | Workspace | Environment reports no Git repository | No commit/history claim |
| Production build | `npm run build`, release 1.0.2, 14 December 2026 | License inventory, clean compile/lint/bundle, **40/40 tests**, Heft package and archive audit pass; no lint warnings. Build/test about 26.3 s, packaging about 0.7 s | Not an installed-package test |
| Browser workflows | `npm run test:visual`, Edge, isolated fixture harness | **23/23 pass**, including the prior 18 journeys plus gutter/theme/lifecycle/layout checks and browser-title navigation/search/setup/container checks | All records/permissions in these tests are fixtures, not tenant facts |
| Visual/accessibility | Local preview, 390/768/1440 widths; 1920x1080 keynote; 1024x600 form | Light/dark screenshots inspected; page overflow checks and mobile caption clearance pass; no serious/critical axe WCAG A/AA findings on tested desktop routes and dark form; trusted Tab containment/Escape/focus restore pass; reduced-motion static art decodes | Actual host bounds, 200% browser zoom, screen reader and final human approval remain |
| Archive | `sharepoint\solution\ms-employee-hub-spa.sppkg`, v1.0.2 / solution 1.0.2.0 | **1,286,325 bytes**; SHA-256 **de58cc6777aa3ce401956b08dda9c598225cedd44867f51e1d85fb83ef1b4dd3**; one hashed JS entry **588,521 bytes**, media **1,356,698 raw bytes**, no duplicate media; GIF/static/map/notices included; review markers absent | Verify uploaded bytes and actual published/loaded asset |
| Entry asset | Production archive | `ms-employee-hub-single-page-application_ed80f20c1dae99802591.js`; all original component/solution/feature IDs preserved | Asset HTTP 200 / JavaScript MIME / current catalog version after deployment |
| Host presentation | Signed-in `spatesthub` via supported localhost:4323 debugging | Matching gutter/app light and dark colors, unchanged 47px reservation, 1249px-high app scroll area and correct workspace/scenario/search titles; no domain mutations during verification interactions | Connected source only; new package not published |
| Software attribution | Build-generated inventory + Data & lists | 142 distinct production dependency license texts included, deduplicated where identical; 21 upstream declarations lacking root license files explicitly disclosed; D3 copyright/MIT text verified in the archive and browser | SharePoint-provided framework terms and supplied-media distribution approval remain separate |
| Handoff cleanup | Local session | Temporary reference/app preview servers stopped; persistent package hash and bytes match release-evidence.json | No tenant process or data was changed |
| Dependency audit | `npm audit --omit=dev` | Zero production vulnerabilities. Full dev tree: 48 advisories (2 low, 44 moderate, 1 high, 1 critical); critical `websocket-driver@0.7.5` path is in scaffold development tooling, not packaged | No forced framework change or suppression. Tooling review remains required; no waiver is implied |
| Authenticated provisioning | No destination authorized yet | Not run | Tenant/auth/permissions |
| Installed release + keynote | Not run | Pending | Publication, loaded bundle, human sign-off |

## Reusable playbook

Follow the active SPA requirements in [agentic-creation-rules-spa.md](./agentic-creation-rules-spa.md). Keep this tracker current with evidence-backed Markdown checkboxes, precise in-progress/blocked labels and the latest progress summary. Machine-readable evidence and screenshots supplement this file; they do not replace it.

## Open decisions

- Destination web/catalog scope and deployment authorization: unresolved; the single blocking prerequisite is tracked in Phase 8.
- Final installed visual/keynote and supplied-media distribution approval: reserved for the Phase 8 acceptance review.
- Development-tool advisory handling: no forced framework change, transitive major override or waiver is approved; the advisory state and supported-baseline constraint remain recorded in the evidence ledger.
