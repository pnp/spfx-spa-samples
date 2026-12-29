# Closing Bell | design review and delivery checklist

**Status: publication draft; source/debug baseline verified, installed release acceptance open.**
Start with the [sample story](README.md), [architecture](docs/architecture.md),
[data model](docs/sharepoint-data.md) and [setup protocol](docs/setup-and-deployment.md).
The tracker follows Momentum's decisions -> contracts -> delivery -> evidence model, specialized
for this investment-review SPA. It does not import Momentum's task, owner-only or Graph features.

## 29 December 2026 | implementation and publication checkpoint

- [x] Preserve the generated SPA adapter, persistent React root, stable IDs and exact SPFx line.
  Keep the experience reusable behind typed application-owned props.
- [x] Implement Overview, Decision lab, light/dark, seven analytical panels, all evidence tables,
  coordinated cap/trace, keyboard inspection, Escape/focus and application-scoped fullscreen.
- [x] Implement typed current-web lists, explicit setup consent, animation/static alternative,
  real progress, server-clock/ETag coordination, safe resume and original-GUID bindings.
- [x] Optimize setup: one existing-field/seed inventory per list, serialized schema writes,
  read-back of all 54 new fields and no per-valuation-key probes on the clean path.
- [x] Implement per-mounted-app/web/user verified snapshots. Warm shared navigation/detail is
  network-free inside 15 seconds; one 60-second scheduler checks relevant versions.
- [x] Keep warm figures mounted, load only changed scoped rows and expose force Refresh.
  Details have independent checks/errors/retry/cancellation. Lost access/storage clears affected data.
- [x] Implement restore-first missing-list recovery. Missing configuration with surviving data is
  damage, not permission to rerun initial setup. Detection/review does not write.
- [x] Pass 28 application tests, 35 recorded browser cases, clean production build/type/lint and
  archive audit. Record simulated versus authenticated versus installed boundaries below.
- [x] Verify actual local HTTPS SPFx code on an authenticated Ready SharePoint web: seven panels,
  reference KPIs, real REST reads, no fixture overlay or application error.
- [x] Prepare public README, timed demos, architecture/data/setup guides, screenshot provenance,
  placeholder sample metadata and publication checks. Keep tenant configuration/history local.
- [x] Validate 10 public Markdown documents, 124 local links/anchors, four metadata thumbnails,
  all five screenshot assets and the recorded archive fingerprint. Confirm the release check
  rejects placeholder metadata as intended. No runtime rebuild or tenant mutation was needed;
  the existing HTTPS debug watcher remains available.
- [ ] Replace the user-approved GitHub placeholders and review the destination gallery taxonomy.
- [ ] Confirm destination source license and redistribution rights for supplied branding/artwork.
- [ ] Publish only after installed-package, least-privilege, accessibility and presentation gates
  are completed or their exact limitations are accepted and documented.

**Product test:** on an approved site, inspect the quarter, trace concentration, preview a cap,
open exact evidence and see an authorized source-list edit reflected without hidden data resets
or a whole-dashboard reload.

## 0. Decisions and review gates

- [x] One standalone SPA; no extra web part, Copilot component, Teams app or backend.
- [x] Preserve both approved views and their visual language. Existing native React/SCSS controls
  remain an explicit exception to the reusable guide's Fluent v9 default for new creations.
- [x] Use focused D3 with React-owned SVG; chart geometry, figures and narratives follow list facts.
- [x] Fixed illustrative **Q3 2026 / USD** investment story. Do not shift it to today's dates.
- [x] Setup consent explicitly includes 53 illustrative business rows. This sample does not
  implement Momentum's empty project or optional sample-batch generator.
- [x] Business edits happen in SharePoint. Cap and Reset are local presentation/scenario actions.
- [x] Require effective Manage Lists plus View/Add/Edit Items for setup, not an owner-membership
  test. Ordinary viewing needs access to all dependencies.
- [x] In-memory verified caching is now the agreed SPA-5 behavior. Persistent business caches,
  silent fixture fallbacks and market streaming remain out of scope.
- [ ] Obtain human approval of light/dark fidelity, branding clearance and projection readability.
- [ ] Resolve the previously deferred development-tooling advisory before any use requiring its
  remediation; this documentation task does not suppress or fix dependencies.

## 1. Reference and identity inventory

| Concern | Preserved identity / source |
|---|---|
| Product | Closing Bell / supplied ZavaPulse visual identity |
| Host | [DashboardSinglePageApplication.tsx](src/DashboardSinglePageApplication.tsx) |
| Component | `f3c13acf-fd55-4dd5-ab90-7258e92248db` |
| Solution | `c92f2740-c8d8-47b7-8b52-b9b254a0be04` |
| Feature | `44881a56-412c-49fb-94a8-23ebf6fc1e69` |
| Framework | SPFx `1.25.0-beta.0-61102155`, React/DOM `18.3.1`, scaffold-compatible TypeScript/Heft |
| Current package | `1.0.5.0`; [sanitized fingerprint](assets/release-evidence.json) |
| Schema / seed | [schema.ts](src/application/schema.ts) / [seed.ts](src/application/seed.ts), version 1 |
| Reference boundary | Approved Closing Bell composition and Sankey pattern informed the implementation; original local design files are not publication dependencies. |

### Canonical inventory

| List suffix | Custom fields | Initial rows |
|---|---:|---:|
| Setup | 15 | 1 operational |
| Portfolios | 8 | 1 |
| Valuations | 6 | 22 |
| Sleeves | 9 | 5 |
| Regions | 5 | 4 |
| Allocations | 5 | 20 |
| CapitalMovements | 6 | 1 |
| **Total** | **54** | **53 business + 1 operational** |

All list titles begin `ZavaClosingBell`. The [data dictionary](docs/sharepoint-data.md) distinguishes
13 indexes, seven unique keys and seven lookups from the column counts. Progress counts verified
work, not requests, retries or elapsed seconds.

## 2. Contracts to prove

| Surface | Inputs, behavior and acceptance |
|---|---|
| First use | Read-only inspect -> site/data/rights disclosure -> explicit consent -> genuine progress -> verified Ready. No manual field creation or fake charts. |
| Resume | Recheck rights/identities/lease; preserve completed records and edits. Uncertain creates reconcile by stable key. Losing initializers cannot fail another run. |
| Overview | Four KPIs, seven panels, three signals and exact tables derive from the same coherent financial model. |
| Decision lab | Shared scenario/selection, growth/drawdown, ordered valuation inspection, attribution and risk desk. |
| Details | Render verified evidence immediately; scoped revalidation, local errors/retry, cancellation and restored focus. No parent blanking/reset. |
| Warm navigation | Zero requests inside 15 seconds. Local appearance/filter/hover/scenario changes are network-free. |
| Background / force | One visible/online 60-second scheduler; grouped version hints and changed rows only. Force bypasses hints and rechecks access/schema. |
| Recovery | Name absent/inaccessible storage, invalidate affected data, offer contents/Recycle Bin/Check again. Never adopt a replacement or automatically reset lists. |
| Hosting | Explicit viewport wrapper for the SPA; container layout remains reusable. No SharePoint chrome removal or global body restyling. |
| Publishing | Accurate metadata/screenshots, no local tenant instructions as defaults, licensed assets and a verified installed bundle. |

## 3. Delivery sequence and remaining gates

### A. Baseline and real-service slice

- [x] Preserve the adapter/contracts and implement one end-to-end typed setup/read/chart/evidence path.
- [x] Capture the real missing-field 400 behavior and schema race; use filtered reads and serialized
  writes with a bounded retry for the specific known transient error.
- [x] Verify earlier authenticated clean/resumed setup, fields/default views/relationships, edited
  data driving all seven geometry categories, and restoration of the intentional test edits.
- [ ] Repeat absent-list provisioning and optimized setup timing for the current package on an
  explicitly approved clean web. Historical setup evidence is not a new installed-package pass.

### B. Onboarding, storage and recovery

- [x] Automated no-write first visit, denied setup, progress, reduced motion, partial retry,
  active lease, schema conflict, actual ETag requirement and server-clock skew handling.
- [x] Automated missing Setup/manifest/required list, replaced GUID, access loss and safe Ready
  resubmission checks. No hidden reseeding of deleted business rows.
- [ ] Validate with separate real setup/contributor/reader accounts and the intended site permission
  model, including denial during a read and a second independent setup client.
- [ ] Review long-running heartbeat/lease loss, uncertain committed writes and recovery on the
  intended network. Never reset unknown or edited site content to force a pass.

### C. Everyday review and data changes

- [x] Finance anchors, allocation reconciliation, D3 mutation and independent React hosts.
- [x] Cold/force 25-request fixture budget; warm 0; unchanged 1; one changed non-paged list normally 3.
- [x] Scheduler/coalescing, stale labels, retained warm view, independent detail retry/cancel and
  clearing data after confirmed loss of access/storage.
- [x] Browser matrix at eight sizes, both views/themes, evidence/focus, cap/cash, setup and recovery.
- [ ] Repeat selective-read/change evidence in the current live host; record actual timings rather
  than translating request counts into latency promises.
- [ ] Physical iOS/Android, 200% zoom, keyboard-only, screen-reader, contrast and final visual review.

### D. Release and sample publication

- [x] Production compile/lint/tests/archive audit; one hashed JS entry, five media assets,
  no duplicate media/fixture code, packaged font license.
- [x] Capture working React screenshots and document their fixture provenance.
- [x] Prepare business, technical and extended demo scripts with honest fallback boundaries.
- [ ] Fill final GitHub source/raw/download/reference URLs in [sample.json](assets/sample.json).
- [ ] Confirm repository license and artwork distribution. Do not infer clearance from bundling.
- [ ] Run `npm run check:publish`, then inspect the repository's actual staged file list after moving it.
- [ ] With operator approval, verify uploaded hash, actual catalog identity/scope,
  CurrentVersionDeployed, new asset HTTP 200/MIME and a fresh non-debug page with no localhost requests.
- [ ] Rehearse the installed package and safe edit/restoration; obtain independent human acceptance.

## 4. Rehearsal and evidence

Use the [five-minute business story](Closing-Bell-5-Minute-Business-Demo.md) for a keynote,
the [developer script](Closing-Bell-5-Minute-Tech-Demo.md) for implementation,
and the [ten-minute journey](Closing-Bell-10-Minute-Demo.md) for deeper validation.
No spoken narration should imply market streaming, executed trades, production certification
or installed verification from a fixture/debug view.

| Evidence tier | Expected versus actual | Record / gate |
|---|---|---|
| Application | Finance/schema/lease/paging/cache/detail/lifecycle regressions passed, **28 tests** | [Tests](src/tests/Dashboard.test.tsx); local, not real-account permission evidence |
| Browser fixture | **35 cases**, zero recorded errors/failures; cold 25 and warm 0 requests | [Runner](scripts/check-ui.mjs); generated operational output is not source-published |
| Production archive | **1.0.5.0**, 170,853 bytes, one 177,847-byte JS entry, five media files | [Fingerprint](assets/release-evidence.json); rebuild and verify your exact upload |
| Authenticated source/debug | Current local SPFx entry loaded on a Ready web with seven panels and reference KPIs | Ready-site source smoke; no fixture overlay, no new current-version fresh provisioning claim |
| Historical live setup | Seven lists/54 fields/54 items, recovery, preserved edits and actual chart mutations | Earlier source; not a current installed-release certification |
| Installed package | Current fresh non-debug 1.0.5.0 verification pending | Operator catalog/hash/asset/UX gate |
| Publication | Content prepared; destination placeholders and license/artwork review open | [Publishing checklist](docs/publishing.md) |
| Presentation | Timed business/technical scripts prepared | Human visual/accessibility/rehearsal acceptance pending |

The local development watcher may remain running while the user tests. No Git repository,
commit, tenant policy change or catalog deployment is authorized by preparing this content.
