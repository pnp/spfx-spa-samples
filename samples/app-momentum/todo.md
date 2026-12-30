# Momentum | design review and delivery checklist

**Status: SharePoint debug validation underway.** The development server is not an installed release. Start with the [visual walkthrough](design/Momentum.pdf), [experience specification](design/experience.md) and [list model and setup protocol](design/sharepoint.md). No Graph grants or catalog changes made.

### 29 Dec 2026 · Implementation checkpoint

- [x] Sample publication materials: [README](README.md), [gallery](assets/sample.json), nine app screenshots, three timed walkthroughs and [publishing guide](docs/publishing.md). Verified a separate clean install/build with the configured registry, 4 Heft tests, 13 local checks, and all 5 catalog images inside the archive. [Current local evidence](assets/release-evidence.json) supersedes the earlier phase A fingerprint. GitHub target and public registry availability remain unverified. Nothing published.
- [x] Mobile optimization and [touch journey](tests/mobile.spec.ts): at 390×844 Add work was initially below the fold. The compact Board now shows one stage, stage counts and arrows, the next milestone and visible Add work. Verified key 44 px controls, a 16 px title input, creation, assignment and movement via Status, milestone and Brief edits, announcement publishing/editing and Progress detail in Chrome touch emulation. Checked 320×640, 390×844, 844×390 and 768×1024; reviewed phone and tablet screenshots. All 13 local tests, changed-file lint and SPFx type checks passed. Local debug bundle served via HTTPS.
- [ ] Validate on physical iOS and Android devices in the target SharePoint host, especially virtual keyboards, safe areas, native date pickers and touch scrolling. Local emulation does not clear this gate.
- [x] Added [FlowPilot sample generation](src/data/samples.ts) to the final wizard step and settings review. Ten tasks and up to five announcements, balanced active roster assignments, milestone/date mapping and verified progress with retry. All 12 local tests passed, including 2/3/5/10/14-stage layouts, tasks-only mode and interrupted writes in both paths. Lint and SPFx type checks passed. Confirmed the 10+5 preview on `spatest6` and canceled without writing. Live generation and installed-package verification remain separate.
- [x] Use the configured list names only. Generic recovery explains missing or inaccessible lists, offers restoration first, and requires owner confirmation before re-provisioning empty Work or Announcements storage. Configuration and parent lists require restoration to preserve relationships.
- [x] Renamed the optional tab to **Announcements** for project-wide updates. Kept `Momentum News` storage and both configuration fields unchanged. Verified eight existing items and a 420 px vertically resizable message field in the `spatest6` debug editor; canceled without writing.
- [x] Client-side caching and background checks are now the [SPA-5 default](agentic-creation-rules-spa.md#spa-5-mandatory-client-side-caching-and-background-refresh). Four warm Board/Progress switches on `spatest6` generated one metadata request and no row downloads. Fixture counters verified one metadata check and zero item reads over an idle minute, only Work reloaded after a move, and one full Work read on forced refresh.
- [x] Unified Fluent button tokens across tabs, settings and dialogs. Verified Pulse Edit brief on `spatest6`: white icon and text on plum, 8.68:1 text contrast. Eight local tests passed after checking settled colors across the brand/mode matrix; SPFx types and lint passed.
- [x] Restored independent High, Blocked and Overdue markers from [01-board.png](design/01-board.png). Verified live card text and the all-three combination, unblocking and completed-task exclusion in browser fixtures. Eight local tests passed; lint and SPFx type checks passed.
- [x] Restored all four [Progress panels](src/components/ProgressDashboard.tsx), interactive task tables, definitions and site-time read stamps. Verified on `spatest6` debug: 2 of 11 complete (18%), 9 open; blocked, In progress, next-seven-day and unassigned drill-downs returned 2, 3, 3 and 1 rows respectively. No live task mutations for this check.
- [x] Distinct Relay, Forge, Form and Pulse chart colors for light and dark appearance. Verified computed chart colors across eight previews, cancel without writes, changed chart geometry with fixture edits, empty/reopened work and year boundaries. Eight local tests passed, plus lint and SPFx type checks. Production repackage and live mutation acceptance remain separate.
- [x] Corrected preview visibility: Fluent portals no longer inherit the opaque application shell. Verified the rendered `spatest6` Board, five lanes and Relay artwork beside the open drawer. Added a composited screenshot regression check; DOM visibility alone missed the obstruction.
- [x] Live appearance preview: move project settings into a right-side drawer and use a bottom panel on phones. Confirmed Forge → Relay → Escape restored Forge artwork and colors on `spatest6` without saving. Browser fixtures verified mobile Cancel, desktop Escape, restored gear focus, zero preview writes and saved theme read-back. All six browser tests, lint and type checks passed.
- [x] Verified all five tabs on `spatest6` in localhost debug. Used the settings gear to enable News: verified `Momentum News` with inherited permissions, no posts, `IncludeNews` and `NewsEnabled` both true, Ready and lease cleared. Kept Pulse. No live sample posts or task edits were made in this check.
- [x] Shared theme and News controls, personal appearance selector in settings, no System button in the header. Six local browser tests passed, including theme change, News publish/edit/hide/re-enable with posts preserved and accessible dialog dismissal. Changed-file lint and SPFx type checks passed. This source update is not in the earlier package.
- [x] Verified five columns without overflow at 1280, 1440 and 1861 px in Chrome. Live panel grew from 1240 px (124 px overflow) to 1500 px (five 287 px lanes and zero overflow). Four-stage projects keep their existing width.

- [x] First-use permission screen: verified the missing-list message and enabled **Set up project** on `spatest6` through HTTPS localhost debug. No provisioning attempted. Six browser tests passed, including disabled setup for a non-owner, an owner missing Manage Lists, an owner missing Edit Items, and denied ownership lookup. These denial cases used fixtures, not separate tenant accounts. Changed-file lint and type checks passed. The previous package does not include this debug update.
- [x] Retain the generated SPA adapter, React root, IDs and SPFx line. Install Fluent UI v9, scoped styling, D3 scales and separate review tools without picker overrides. [Host](src/MomentumSinglePageApplication.tsx) · [React entry](src/components/Momentum.tsx).
- [x] Implement [schema](src/data/schema.ts), [current-web REST](src/data/sharePoint.ts), [setup coordinator](src/data/setup.ts) and [work reads/writes](src/data/board.ts). Exercise locally with simulated HTTP, not a tenant. The owner check currently requires **direct membership in the associated Owners group** and effective rights; test the target site's group model before use.
- [x] Build [six-step setup](src/components/Setup.tsx), four image treatments, mode switch, [Fluent people controls](src/components/People.tsx), [Board and first D3 stage chart](src/components/Workboard.tsx). Include title-only Backlog, editor, filtered owner options, drag and status selection.
- [x] Run [unit tests](src/tests/Momentum.test.ts), [browser journeys](tests/journey.spec.ts) and archive checks. Fixed an interrupted-run regression where retry kept the first wizard step instead of mounting the resume review.
- [ ] **Next gate:** confirm the authorized empty test web, approved local-debug route and accounts. Prove absent-list schema, optional News variant, ETag conflicts, roster identities, calendar dates, lease recovery and installed browser behavior with real service responses. No authorization to deploy or change permissions is implied.
- [ ] Finish granular focus/detail refresh, page continuations in directory search, long-running lease/ownership race tests, accessibility verification, remaining visual acceptance and additional live permission and write checks.

**Product test:** on one project site, a teammate can find a piece of work, change its owner or move it, and see the same result in SharePoint and Progress. No process templates, backlog grooming, sprint planning or separate reporting setup required.

## 0. Decisions for review

- [ ] Accept the [Board](design/01-board.png) as the landing page. Use the expanded campaign on first entry, a compact option for daily work and smaller screens. Keep the reference's warm paper, runner and red date rail as **Relay**. Approve the other three looks and independently review dark mode.
- [x] Workflow: **2..n work stages** with one final, completed stage; **2..n dated milestones** at setup, not one milestone per stage. No new lists or Choice columns per stage. A task may link to one milestone. The timeline is not a forecast.
- [x] [Quick capture](design/18-quick-capture.png): only the title is required from the user in the first stage, even if renamed. Require an active roster owner and due date to advance, including directly to Done.
- [x] Design decision: when enabled, [Announcements](design/06-news.png) is the fifth top-level tab after Progress. Its badge counts published posts, not unread messages. No feed or second entry on the Board.
- [x] Start empty by default. Relay is preselected; Announcements and FlowPilot sample content are separately opt-in. Only confirmed batches create shared sample items.
- [x] Inherit site permissions. Require a verified site owner with the necessary rights for list creation, including resumed setup and later News provisioning. Manage Lists alone is insufficient. The project roster grants no access.
- [x] Compare PnP, João Mendes, hTWOo and Fluent v9 for this scaffold. [Local compatibility evidence](design/experience.md#picker-validation) separates package builds, browser fixtures and outstanding tenant checks.
- [x] Picker decision: Fluent UI v9 `Combobox` for both experiences. Use the tested `@fluentui/react-components@9.74.9` baseline, multiselect for the project roster and single-select for a task owner. Momentum owns the [connections and identity mapping](design/sharepoint.md#people-data-access). No additional picker package, peer override or TypeScript path workaround.
- [x] Engineering start approved on 29 Dec 2026. Real web writes, Graph grants, package publication and demo preparation remain separate approvals.

The exact test web, accounts, Graph consent and deployment scope are live validation and release decisions.

## 1. Reference and identity inventory

- [x] Review the supplied Board/Roadmap screenshots and the reference project's `spfx-full-screen-poc/solution/src/experiences/demos`: `experiences/projects/index.tsx` and its README, `DemoApp.module.scss`, `catalog.ts` and `assetUrls.ts`. Preserve campaign split, two-tone headline, people, three facts, dated strip, work search, tactile cards, non-drag stage control, numbered dates, mission and return to Board. The demo uses a local store, four fixed labels, sample people, dates and risks. Do **not** port that persistence, gallery reset/exit or fictional fallback.
- [x] Review [active SPA-1 through SPA-12](agentic-creation-rules-spa.md) and `..\ms-employee-hub\src\data\provision.ts`, `repository.ts`, `src\tests\Provision.test.ts` and its checklist: filtered schema reads, actual ETags, heartbeat during slow work, owner-safe failure, and item-change checks. Apply the mechanisms, not that app's data or broken inheritance. Keep the reusable rules unchanged; this checklist specializes them for shared project data. No legacy Copilot playbook.
- [x] Inspect [manifest](src/momentum-single-page-application.manifest.json), [solution](config/package-solution.json), [host](src/MomentumSinglePageApplication.tsx) and [packages](package.json). Keep `MomentumSinglePageApplication`, component `7e7c0f93-0b9f-41d1-a827-4a526b5fa0f6`, solution `d902adb3-d66a-4a54-b1ac-3057fee2fb19`, feature `9c79a2a4-46bf-4b02-b210-987bd57589c8`, generated aliases, localization, bundle and `solution/momentum.sppkg`. Today npm `0.0.1`, manifest `*`, solution/feature `1.0.0.0`; reconcile release versions before packaging, not now.
- [ ] Preserve SPFx `1.25.0-beta.0`, React/DOM `18.3.1`, TypeScript `~5.8.3`, rig and Heft; use a supported Node line from package.json (propose 22.14+ within 22). After approval declare directly used same-line SPFx HTTP/context packages, Fluent UI v9 components/icons, scoped Griffel, SCSS modules, focused `d3-scale`, `d3-shape` and types, compatible lint/test/browser tooling. Review dependency cost, licenses and advisories; no upgrade by stealth.

## 2. Contracts to prove

| Surface | Inputs, actions and acceptance |
|---|---|
| First use | Read-only inspection -> project/dates/mission -> four looks -> people -> stage count/names -> milestones -> News and review -> **Start provisioning** -> real progress -> verified Board. Back retains input in memory. Denial, competing setup, incompatible version, interrupted start and retry have distinct messages. |
| Shell | Momentum / project, Board, Roadmap, Brief, Progress, optional News with total, refresh/read time, OS/light/dark, settings, current user. Back/forward and bookmarked item work without taking over host history. Unknown/deleted links offer recovery. |
| Board | Search title/label/owner, My work, clear, create globally/in column, open, edit, move via drag or named menu, confirm recycle. Status = stage. First stage: title alone, Normal priority, no invented owner/date. Other stages: require owner and date. |
| Roadmap / Brief | Date markers and numbered rows open the same milestone editor. Add/edit, validate, confirm removal only when safe. Edit mission and context once; hero and Brief agree. Back to Board keeps selection. |
| Progress | Current project, not a forecast. Counts, D3 shapes, exact tables, definition and source links, drill into matching work. Open detail reads independently. |
| News / settings | News tab -> dated list and reader -> read/create/edit. Off removes the destination, badge and post queries. Preview/apply brand; maintain dates, roster and workflow. Confirm list changes separately; cancel is write-free. |

### Canonical inventory for planning

All titles have prefix `Momentum `. `!` = required; `K` = required indexed unique text `Key` on **each** list. Built-in Title required; standard system fields excluded. Full constraints and wire types: [data dictionary](design/sharepoint.md). Generate future totals, consent and read-back from one typed definition.

| List | Custom fields besides K | Custom incl. K | Indexed incl. K | Unique | Restrict lookups |
|---|---|---:|---:|---:|---:|
| Setup | SchemaVersion, SeedVersion (integer!), State (choice!), RunId (text), LeaseUntil (instant), Step (text), SetupInput (plain note), IncludeNews (bool!) | 9 | 1 | 1 | 0 |
| Project | StartDay, EndDay (date!), Mission (note!), Context (note), Brand (choice!), NewsEnabled (bool!) | 7 | 1 | 1 | 0 |
| Team | Person (user!), Active (bool!) | 3 | 2 | 1 | 0 |
| Stages | Position (integer!) | 2 | 1 | 1 | 0 |
| Milestones | TargetDay (date!), Detail (note), State (choice!) | 4 | 2 | 1 | 0 |
| Work | Details (note), Priority (choice!), Owner (lookup), Stage (lookup!), DueDay (date), Label (text), Milestone (lookup), Blocked (bool!), BlockReason (text) | 10 | 5 | 1 | 3 |
| News (opt-in) | Body (note!), PublishedAt (instant!) | 3 | 2 | 1 | 0 |
| **Off / on** | **0 app-leased business keys; Person is separate from domain lookups** | **35 / 38** | **12 / 14** | **6 / 7** | **3 / 3** |

For P people, S stages, M milestones: 6 or 7 shells and editable views, one operational installation item, **1 + P + S + M** business items plus 0, 10 or 15 opted-in sample rows. Example P=S=M=4, announcements on: 7 lists, 38 fields, 13 business rows (28 with all samples), 1 setup row. Count verified indexes/uniqueness as field properties, not extra columns. User resolution, lease renewals, paging and retries are not business rows. Setup progress units: verified shells + fields (including constraints) + views + installation row + business rows + relationship/live read + Ready read-back = **63 / 68** without samples plus one unit per verified sample. Unknown-duration inspection stays indeterminate.

### Evidence dependencies

| Fact or inspector | Fresh dependencies | Definition and change check |
|---|---|---|
| Complete / radial arc | Work, Stages | Tasks in highest position / all; display count and rounded whole percent. Reopen changes both. No work = no rate. |
| Due soon / overdue / date histogram | Work, Stages, site day | Open work: overdue before today, next seven days [today,today+6], later thereafter, or No due date. Undated items are never overdue or due soon. Buckets sum to open. |
| Blocked / owner load | Work, Stages, Team | Open and flagged; per-person open count, including zero, plus Unassigned for missing owners. Exclude unassigned tasks from My work. Never present counts as capacity. |
| Stage bars, column counts, filtered work | Stages, Work, Team; Milestones for linked detail | Group by stable stage, ordered by Position. Board filters change visible counts only. Rename changes labels, move changes geometry. |
| Next date / milestone strip, linked work and Roadmap | Project, Milestones; Work and Stages for linked count | Sort by day then Key. First not Done, even if late. Completed checkpoints / all independent of work. Date edit moves a marker. |
| Brief / team | Project, Team | One mission, active roster. Photos never block numbers. |
| News count / reader | Project.NewsEnabled, then News only when on | Count published items visible to the viewer across all pages, not just the current page. Newest PublishedAt first, Key breaks ties. Publish increments after read-back; reading and editing do not. |

## 3. Delivery sequence (all future work)

### A. Baseline and real-service slice - stop before feature expansion

- [ ] Confirm authorized empty test web and installed destination, beta SPA availability, valid normal browser sign-in, site time zone, roles (setup, contributor, visitor, second initializer), Graph consent decision, approved asset distribution and reference viewports. Use supported `PortableComponent.aspx` in that web. No hosting page or homepage edit.
- [x] Keep `BaseSinglePageApplication` a thin adapter: stable contracts for current web/user, owner document/container, authenticated SPHttpClient and Graph transports, layout and optional navigation. One React root, dispose on `onDispose`. Reusable React app owns repositories, setup coordinator, mappings, calculations, UI and routing. No full context, unrelated web part, global resets or host chrome removal.
- [ ] Establish separate labeled fixture harness, deterministic sample and failure controls, Heft asset copying and test mappings. No fixture path in production. Agree visual baselines before reproducing them.
- [ ] Build the two Fluent v9 controls and typed data adapters. Test debounced directory search, paging, duplicate names, rejected searches vs no matches, photo fallback, keyboard removal and ignored stale responses. Prove no user registration before consent and no directory searches from the owner picker.
- [ ] On the authorized web, verify Graph identity -> SharePoint user -> Team row -> Work.Owner lookup by read-back. Test denied Graph access, an unresolved account, a removed owner between edit and save, and a successful assignment with Graph unavailable.
- [ ] Build the smallest end-to-end wizard/consent path, branded light/dark shell, created-from-absent typed lists, verified read-back, one live work editor and one D3 stage chart. Prove real Person resolution, indexed Restrict lookup, date round trip, exact ETag edit, second-client conflict and shared-list permissions. Test News off first. No private list planned; private-key tests are inapplicable unless scope changes.
- [ ] Demonstrate cold visit without writes, consent, verified Ready, genuine list edit -> fresh dialog/chart, then Ready revisit without mutation. Capture actual requests and timings. If blocked, name the gate; local review cannot clear it.

### B. Complete onboarding and recovery

- [ ] Verify owner-only initial creation, resume and later News creation. A non-owner with Manage Lists, an unverified owner or an owner missing needed rights must not trigger writes. Prove ordinary contributors can still use the provisioned Board.

- [ ] Implement both setup variants, dynamic review counts, unique labels, picker keyboard support, project dates, milestones, preview and Back. Recheck readiness/access on submit. Include bundled progress GIF and equivalent still, real steps and polite announcements.
- [ ] Prove setup bootstrap race, conditional acquisition, slow-request renewal, lease loss, failure during heartbeat cleanup, owner-only release, refresh after partial creation, uncertain POST reconciliation and resumed rows with preserved IDs, edits and versions. Verify no late writes after disposal.
- [ ] Test filtered missing-field reads vs 400, schema conflict, exact transient schema race, incompatible versions, denied creates, throttling, partial batches, invalid lookup and missing ETag. Compare off/on counts, views and actual permissions. Never reset site content.

### C. Everyday use

- [ ] Verify title-only, owner-only and date-only additions to a valid Backlog title; read back nulls. Test renamed first stage, two-stage workflow, direct creation outside Backlog, canceled move, conflict, return to Backlog, invalid direct list edits and chart totals.

- [ ] Deliver Board editing, roster-restricted assignment, drag/drop and keyboard/touch equivalence, busy and conflict handling, search, filters and empty states. Prove persistence across browsers and protect dirty drafts.
- [ ] Deliver milestone editor and date scale, Brief, site branding, roster maintenance, safe stage changes, opt-in News list creation and enable/disable/re-enable without loss. Validate no orphaned tasks or stale assignment.
- [ ] Verify [News navigation](design/17-news-states.png) with off, zero, 1, 5, 10 and paged posts. Check badge failure without Board disruption, reader/editor permissions, phone Back and focus, stale links when off, no disabled item requests, and restored totals on re-enable.
- [ ] Complete Progress charts, details, live data definitions and tables. Edit each source in SharePoint; check paths, lengths, labels, counts and narrative. Cover 0/1/many, ties, long text, reopened, overdue, deleted and invalid records.
- [x] Reuse per-instance, per-web and per-user in-memory snapshots. [Background and force-refresh contract](design/sharepoint.md#5-rest-and-freshness-contract). Preserve conditional writes, read-back and targeted invalidation.

### D. Validation and release

- [ ] Unit/protocol, React integration and browser tests: correct request formats, paging, regional dates/DST, derived figures, roles, session preference, two mounts, cleanup, rapid route changes, dirty drafts, trusted Escape/focus restoration, no background left inert. Exhaust every retained navigation/action path; no placeholder or page errors.
- [ ] Inspect pixels vs supplied references and approved designs at matching dimensions/fonts. Check 360/768/1280/1440+, 200% zoom, both modes, four brands, keyboard-only, contrast, screen reader, reduced motion, responsive container, installed bounds and decoded imagery. Validate D3 in real browser, not mocks.
- [ ] Proposed p95 targets on agreed tenant/network, P=20 S=4 M=6, News on, 200 tasks/20 posts: Ready entry to usable Board <=5 s, refresh <=2.5 s, detail <=1.5 s, move through read-back <=3 s, empty-web setup <=120 s. Use 30 measured trials per path before claiming p95; record smaller samples individually, no unauthorized site resets. Readiness timeout 30 s with Retry. Test >5k separately with paging.
- [ ] Separate authenticated source/debug validation from package validation. Document exact web, non-owner rights, read-only and isolation checks, counts, timings, preserved edits and any guarded cleanup. Only approved owned test rows; stop on unknown edits. Leave demo usable.
- [ ] Run current compile/tests, lint/type checks and `npm run build` (clean Heft test then production package). Report warnings/advisories. Inspect archive IDs, versions, licenses, JS, artwork/GIF/still, no harness/local references; record bytes and SHA-256. Investigate >1 MiB JS entry, >10 MiB package or >10% growth.
- [ ] With separate approval, verify uploaded hash, catalog identity/scope, `CurrentVersionDeployed=true`, no error, new hashed JS HTTP 200 and JavaScript MIME, correct version loaded with normal caching in a fresh non-debug tab, zero localhost dependencies. Recheck actual installed UX, images, writes, roles and Ready revisit. Preserve rollback evidence.
- [ ] Update README, permissions/editing guide, recovery and release notes. Get visual, accessibility, least-privilege, performance and SLT sign-off independently.

## 4. SLT rehearsal | 90 seconds on an approved, prepared site

1. **0-15 s** Show the four visual choices and review summary on an uninitialized web. No waiting on staged timers; switch openly to a separately prepared project.
2. **15-45 s** Show the mission, assign a real task from the roster, drag Review to Done. Show the same move via keyboard and the list row after refresh.
3. **45-70 s** Open Progress, drill into remaining work, then edit a milestone in Roadmap. Point out that a card move did not rewrite the launch date.
4. **70-90 s** Read the Brief, post an update and change session mode. Confirm a second user sees the update, not the first user's appearance preference. Rehearse access denial/retry. If offline, use the labeled design deck only.

| Evidence tier | Artifact / environment | Expected vs actual | Counts, timings, location / gate |
|---|---|---|---|
| Planning | Design 03 / local | News, pickers, owner provisioning, workflow and Backlog capture agreed | [Designs](design/Momentum.pdf); implementation started |
| Picker feasibility | Isolated SPA probes / Chrome 159 | Three test packages built under different peer conditions; mocked directory/keyboard checks completed | [Results and limitations](design/experience.md#picker-validation); not a live or installed pass |
| Phase A fixture | Chrome, Node 26.13.0, npm 11.20.0 | `npm run test:visual` passed 3/3. Member with Manage Lists denied setup, no writes before consent, clean News-off and injected 403 News-on resume, assignment, drag, Escape, D3 count, dark switch, 375px width check and no writes on revisit | P=2, S=4, M=4: 11 domain rows plus installation; 6/35 or 7/38 lists/fields by plan. Browser suite 19s, not service performance. [Local harness](review/main.tsx) · [fixture transport](review/service.ts) |
| Local package | 1.0.0.0 / `npm run build` | Clean Heft compile, lint, 4/4 unit tests and packaging passed. ZIP integrity and all 3 IDs checked; 8 unique image assets, Graph scope and no fixture markers. JS total 470,207 bytes, largest 470,033 | `sharepoint/solution/momentum.sppkg` · 675,475 bytes · SHA-256 `7fe381c775bd46eee8f484f99c2a4c7587eb7d2be895f13593af5515860c5ba5` |
| Dependency review | npm audit | Full tree: 2 low, 61 moderate, 13 high, 1 critical; `--omit=dev`: 13 moderate. Follow-up detail request was rate-limited (429). Deprecation warnings and unapproved optional install scripts for watcher/esbuild also reported. | Open release gate: investigate and reconcile without forcing unrelated framework changes. |
| Authenticated source | Pending exact web and authorization | Clean, interrupted, concurrent and repeat visit | Record version, rows, fields, times and sanitized evidence |
| Installed | Pending approved hash and catalog | Fresh non-debug and upgrade smoke | Record bytes, bundle, accounts by role, results |
| SLT | Pending rehearsal | 90 s journey and fallback | Record date, environment, misses and sign-off |
