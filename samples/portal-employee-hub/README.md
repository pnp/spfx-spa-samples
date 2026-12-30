# Microsoft Employee Hub

Save an event, review a learning assignment and get help with a presentation display without leaving your Microsoft 365 employee portal. This sample brings **Home**, **HRWeb** and **TechWeb** together in one standalone SPFx single-page application. The pages share navigation, but each workspace starts with a different employee task.

**[Ready-built package](sharepoint/solution/portal-employee-hub.sppkg) · [Test URL](#test-url-copypaste) · [Try it locally](#build-and-local-validation) · [Run the five-minute demo](Employee-Hub-5-Minute-Business-Demo.md)**

![Home with the featured story and navigation for the three workspaces](assets/preview.png)

*All screenshots show the isolated local preview with fictional data. No tenant sign-in is needed to explore it.* This is a SharePoint SPA, not a web part, Teams app or Copilot agent. Deployment requires SharePoint Online with the **beta standalone SPA host**.

| Sample | Built with | Contributor |
| --- | --- | --- |
| `portal-employee-hub` · 1.0.7 | Public SPFx `1.25.0-beta.0`, React 18, Fluent UI v9, TypeScript, D3 | [Vesa Juvonen](https://github.com/VesaJuvonen) |

## Try the ready-built package

Download [portal-employee-hub.sppkg](sharepoint/solution/portal-employee-hub.sppkg).
On GitHub, select **Download raw**. No Node.js installation or local build is required.
Follow [deployment and Graph permission checks](#deploy-for-final-testing), then use the
[copy/paste test URL](#test-url-copypaste).

SPFx SPA tenant features roll out in early 2027; installing the public beta packages alone does
not enable them. Check the [official availability guidance](https://learn.microsoft.com/sharepoint/dev/spfx/single-page-applications/overview).
Site permissions and first-use provisioning consent still apply.

The [creation guidance](agentic-creation-rules-spa.md) and [delivery history](todo.md)
retain authoring context. Use this README for the current package and public SPFx baseline.

## Choose a walkthrough

| Audience | Demo | What to watch |
| --- | --- | --- |
| Intranet and HR leads | [Five-minute business story](Employee-Hub-5-Minute-Business-Demo.md) | An employee prepares for a presentation and follows a support conversation. |
| Site owners and editors | [Ten-minute walkthrough](Employee-Hub-10-Minute-Demo.md) | Start empty, publish an event, add examples and resolve an issue. |
| SPFx developers | [Five-minute technical walkthrough](Employee-Hub-5-Minute-Tech-Demo.md) | Trace a read, a conditional save and a refresh from UI to repository. |

| HRWeb · learning and guidance | TechWeb · technology support |
| --- | --- |
| [![HRWeb personal landing](assets/hrweb.png)](assets/hrweb.png) | [![TechWeb personal landing](assets/techweb.png)](assets/techweb.png) |

**More screenshots:** [Setup](assets/setup.png) · [Empty Home](assets/empty-home.png) · [Review before submitting](assets/request-review.png) · [Conversation](assets/conversation.png) · [Manager view in dark mode](assets/manager-dark.png) · [Phone layout](assets/requests-phone.png)

## How it works

After a verified owner selects **Start provisioning**, the app prepares **13 SharePoint lists, 96 custom fields and one protected setup record**. New workspaces start empty. Select **Generate sample content** to include 91 shared examples. Existing installations do not automatically receive examples.

### Start without samples

Leave **Generate sample content** off during setup. Contributors can start with a Home story, event, workplace or closing price, an HR guide or request, or a TechWeb request, device, catalog item or service. Support requests do not require an assigned device. **Open saved item** on the receipt takes you directly to the record, even if a filter hides it.

All 16 destinations were checked empty. The local suite passed 42 tests and 30 Edge journeys, including touch creation, rotation with a draft, reopening and editing. Real SharePoint and physical mobile-device checks remain separate.

### Manage the workspace

- **Data & lists → Generate sample content** lets owners preview the batch and shuffle fictional team assignments without writing. **Add sample content** creates a new batch, not a reset. Devices and personal requests use the signed-in account. Retry uses the same keys and dates until page reload; inspect partial results before starting another batch. The initial installation instead resumes from its protected setup record.
- **Refresh** above the navigation checks access and readiness, then reloads the selected view even if list versions appear unchanged. The status line distinguishes data reads from version checks. Use **Use device appearance** to undo a personal light/dark override.
- **Restore first:** a missing installation with surviving lists is damage, not a new installation. Check permissions, Site contents and the Recycle Bin. If restoration is impossible, only the independent `EH_Market` series supports owner-reviewed empty replacement after an explicit acknowledgement. The other required lists hold configuration, relationships, saved references or history and require restoration or separately reviewed migration. A denied request is not deletion.

## What works

| Workspace | Experience |
| --- | --- |
| Home | Editorial front page, live personal next-step counts, newsroom/topic interests, search, stories and bookmarks, workplaces/map/preference, events, calendar-file download, company-share illustration with exact data table, news/event creation and editing |
| HRWeb | Personal landing, learning and reading progress, benefits/career/workplace/rewards guidance, non-sensitive time-away plans with weekday/overlap checks, HR request creation/editing/conversations |
| TechWeb | Support intake/review/receipt, conversations, editing, resolution/reopening and owner status processing; device inventory, equipment catalog/request/cancel; service updates/follow preference; owner-only equipment decisions; list-derived support reports and CSV |
| Shared | Home / HRWeb / TechWeb primary navigation, scenario navigation below, current date, signed-in name and Graph photo, light/dark mode, explicit Refresh, source-list directory, independent detail loading/errors, unsaved-draft guards and keyboard-accessible dialogs |

Saved stories, guides and events from all workspaces are available in the shared **Saved** destination. A source list can be opened from every reader and from **Data & lists**. All domain fields remain editable using normal SharePoint list permissions.

## Important demo boundaries

- Initial content is illustrative, with dates anchored to the setup record's **server-created timestamp**. Retrying preserves that anchor and existing edits.
- Requests are **non-confidential demonstration records**, accessible according to the site's permissions. The app does not create private employee case security.
- Do not enter real medical, salary, banking, stock-plan, accommodation, credential or security-incident information.
- HR pages provide guidance, not personal HRIS/payroll/benefits data. Time-away plans are not leave balances or approved absences. Reading progress is not LMS certification.
- Device/service records are editable list information, not Intune diagnostics or tenant-wide service monitoring.
- Company-share values are clearly labeled illustrations, not a financial feed. Currency labels follow the list's consistent currency code; no FX conversion is performed.
- Submitting, replying, reviewing and deciding save actual list records, but do not send email/notifications, grant app access, purchase equipment or fulfill orders.
- Downloading an ICS file does not register for an event or write a calendar invitation.
- Owner decisions are stored in a protected list and displayed as the authoritative decision history. Opening Manager view grants no permissions. This small demo is not a trusted enterprise workflow engine; site owners remain administrators and standard request lists retain normal site permissions.

## Build and local validation

Use the supported Node range in [package.json](./package.json). This solution uses public SPFx
**1.25.0-beta.0**, React/ReactDOM **18.3.1**, TypeScript **5.8.x**, and the generated Heft foundation.

```powershell
npm ci
npm run preview
```

Open [the populated workspace](http://127.0.0.1:5198/) or
[empty setup](http://127.0.0.1:5198/?setup). Reload to reset **local fixtures only**.
Stop the preview with Ctrl+C. To test and package:

```powershell
npm test
npm run test:visual
npm run build
```

- `npm test`: production TypeScript/lint/bundle and focused domain/REST tests.
- `npm run test:visual`: Edge/Playwright journeys, fixture provisioning/recovery/concurrency, persistent-command read-back, responsive bounds, accessibility, independent container instances, themes and keyboard behavior. Requires Microsoft Edge installed. The runner starts its loopback preview when needed.
- `npm run build`: regenerate the license inventory, run clean production tests, bundle with webpack
  and audit the production [portal-employee-hub.sppkg](sharepoint/solution/portal-employee-hub.sppkg).
  This exact package is included for ready-built testing; intermediate/debug output stays ignored.
  Rebuild and revalidate it whenever application source or bundled media changes.
- [release-evidence.json](./release-evidence.json) records actual product/component identities, package version, delivery filename, exact package/JavaScript SHA-256, media cost and duplicate-media audit.

Other preview modes: [owner-access prompt](http://127.0.0.1:5198/?setup&readonly) and
[independent instances](http://127.0.0.1:5198/?two).
For gallery metadata, screenshot automation and submission checks, see [Publishing the sample](docs/publishing.md).

The running local preview identifies its fictional data with a yellow **VISUAL FIXTURE ONLY**
banner; published gallery exports omit that development-only strip. [review/](./review) is
development tooling and is not included in the production bundle. Fixture evidence is
**not authenticated SharePoint or deployment evidence**. The preview has no production backend
and does not persist across reloads.

## Deploy for final testing

No tenant deployment or list provisioning was performed during local creation. Use an authorized test web that supports the scaffold's beta SPA runtime.

1. Use the included ready-built package, or run `npm run build` after source changes.
   Retain the package SHA-256 from the corresponding release evidence.
2. Upload `portal-employee-hub.sppkg` to the authorized app catalog. Verify product `b2959440-8678-4d59-ac6d-538e0f84dd39` before upgrading: the similarly named `ms-employee-hub.sppkg` may be a separate Copilot/web-part product. Do not replace it. Deploy only to the approved scope.
3. Approve **Microsoft Graph / User.Read** in SharePoint API access if not already approved. A missing photo shows initials; permission/network failures produce an explicit warning. No client secret or application permission is required.
4. Verify catalog **CurrentVersionDeployed**, no catalog error, and HTTP 200 with a JavaScript content type for the **new hashed entry**. Upload acceptance alone is not publication proof.
5. Open the [copy/paste SPA test URL](#test-url-copypaste) for the actual destination web.
   The solution does not change the homepage, create a hosting page, or add a web part.
6. As a site owner with **Manage Lists and Manage Permissions**, review the named destination/counts and select **Start provisioning**. The app uses that user's existing session and creates only its application-owned lists.
7. Verify the app loaded the new bundle, then run the installed-test checklist below as both owner and normal site member.

The solution, feature and component IDs are preserved. The canonical package path is
`sharepoint\solution\portal-employee-hub.sppkg`. npm/component version is `1.0.7`;
solution/feature version is `1.0.7.0`.

### Test URL (copy/paste)

After deployment, copy this complete URL into a fresh browser tab. Replace only
`https://contoso.sharepoint.com/sites/your-site` with the exact destination web, including any
subweb. Keep the three query parameters unchanged:

```text
https://contoso.sharepoint.com/sites/your-site/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=f9c26fef-fe29-46c0-9f3a-6b9e2731023f&enableFeatures=SPFxStandaloneSinglePageApplications
```

`componentId` is this SPA's manifest ID, not its solution/package ID. This opens the deployed
app, not localhost debugging or the fixture preview. The URL does not grant permissions or
bypass first-use provisioning consent.

Published verification must use a fresh non-debug tab and the actual new entry recorded in [release evidence](./release-evidence.json), not retained localhost resources or a cached old manifest. Restore normal HTTP caching after any verification bypass and confirm an ordinary reload still selects the new entry. Do not clear authentication or business data.

For supported connected development, `npm start -- --nobrowser` uses HTTPS port **4323**. Use a trusted development certificate and the emitted debug-manifest URL; do not relax browser/tenant protections. Local-debug hosting is not installed-package proof.

### Permissions and persistence

- Standard content, requests, messages, devices and preferences inherit the site's permissions. The demonstration is intentionally not a confidential case repository.
- `EH_Setup` and `EH_Decisions` break inheritance, preserve principals with Manage Permissions, and give other inherited principals Read rather than write rights. The setup consent discloses this behavior. Permissions are read back before success.
- A normal member can use enabled item actions if their actual list rights permit them. SharePoint enforces all requests; a stale UI permission does not override the service.
- Preferences are explicit reader-tagged list records, not private storage or an authorization mechanism.
- Setup status, versions, stable keys, run ID and expiring conditional lease are persisted in the destination web. Throttling honors bounded Retry-After; uncertain creates reconcile unique keys.
- No writes occur on initial readiness inspection, navigation, permission checking or consent display.

### Data and editing

The canonical field, choice, index, precision and lookup definitions are in [model.ts](./src/data/model.ts). [seed.ts](./src/data/seed.ts) generates optional examples, never a production read fallback. [domain.ts](./src/data/domain.ts) validates records and derives the measures shown in the UI.

| List | Rows with examples enabled | Purpose |
| --- | ---: | --- |
| EH_News | 10 | Stories, summaries, plain-text body, publication/expiry, category, image key |
| EH_Events | 6 | Start/end UTC, place, capacity and event details |
| EH_Offices | 4 | Workplace guidance and map percentage coordinates |
| EH_Resources | 14 | Learning, benefits, career, workplace and technology guidance |
| EH_Services | 4 | Editable status, explanation and update time |
| EH_Devices | 3 | Illustrative user-tagged equipment, status and dates |
| EH_Catalog | 4 | Equipment, currency, estimated cost/lead time |
| EH_Requests | 12 | HR/IT/equipment/time-away intake and status |
| EH_Messages | 12 | Typed request lookup, message and timestamp |
| EH_Decisions | 0 | Protected equipment outcomes, notes and dates |
| EH_Preferences | 0 | Bookmarks, reading reviews, interests, office and follows |
| EH_Market | 22 | Dated illustrative closes and currency |
| EH_Setup | 1 operational | Version, status, run ID, expiring lease and stage |

All lists have unique, indexed `SeedKey`; relationships use actual SharePoint lookups. Forms generate stable keys automatically. New records made directly in a list also need an appropriate unique key. Default views expose custom fields.

Amounts are actual currency values with two decimals, not formatted strings. Counts/days use whole numbers; map/battery values use percentage points in 0..100. Optional dates/lookups are nullable. Time-away bounds are civil dates in the configured SharePoint site zone: transport writes local noon as UTC and reads back the date in that same zone; the UI's UTC-shaped date-only values are not event instants. Unknown regional IDs fail explicitly, without substituting the browser zone. Event times remain real UTC instants displayed locally. Maintain resolved status and resolution date together; event ends must follow starts. Invalid facts produce actionable integrity errors, not invented zeros.

When upgrading an already-populated SPA site, review any time-away rows written by the old UTC-midnight implementation before accepting their dates in a non-UTC region. No existing records are automatically rewritten or migrated. This does not affect the separate legacy Copilot product.

Owner-written decisions remain separate from mutable intake records. Use the decision history, not the intake's awaiting-approval flag alone, when interpreting an equipment request.

### Freshness and recovery

- Each mounted app shares immutable, verified snapshots across its views, never across users or sites. Actual HTTP reads remain `no-store`. Local filters and presentation changes use loaded data. Navigation, focus, reconnect and visibility return check versions after 15 seconds; visible idle checks run every 60 seconds. A grouped request compares list GUID, item count and user-modification time. Only missing, changed or invalidated dependencies download rows. Edits use a fresh item and conditional ETag. Writes invalidate affected snapshots before and after the attempt.
- Simultaneous reads use coherent generations; superseded/unmounted work is aborted or ignored. `LastItemUserModifiedDate` is compared around multi-list reads; schema-only metadata noise is not treated as an item edit.
- A detail reads its own dependencies independently. Its loading/error/retry does not replace a healthy dashboard with a skeleton.
- No localStorage, sessionStorage, IndexedDB, service worker or query-result persistence is used. Theme is component state only.
- An interrupted setup creates only missing stable seed keys on retry and preserves edits. Two initializers compete using an ETag lease; a losing run cannot mark the owner failed.
- Setup uses a 180-second lease, independent 20-second heartbeat, server Date clock adjustment and a two-second takeover grace. Pending heartbeats finish before final Ready/failure cleanup; only the owned lease can be released. A transport timeout does not imply a write was rolled back.
- After Ready, deliberate business-row deletion is preserved. Missing/damaged schema is an owner-reviewed repair, not automatic reseeding. Do not delete the setup list to simulate a reset.
- No destructive reset or automated cleanup is supplied. Approved tenant cleanup must separately verify exact web, ownership, edited data and lookup dependency order.

## Installed-test and keynote checklist

Local automated checks do not replace these gates:

- Confirm beta SPA availability, exact destination web, Graph approval, real catalog publication and actual loaded bundle/hash.
- Prove first visit has zero writes before consent. Verify 13 lists / 96 custom fields / 0 business rows by default (91 with samples) / 1 setup record, real indexes/default views, required/precision metadata, lookup IDs and protected permissions.
- Measure startup, refresh and clean setup against the **proposed**, not claimed, 5 s / 3 s / 120 s budgets.
- Interrupt a controlled setup, edit a completed record, resume and confirm IDs/Created/Modified/ETags and the edit are preserved; run two tabs.
- Create/edit a story and event. Save/open/download the event. Change a market value and verify chart, totals and exact table without changing source.
- Review learning; create an HR request and a time-away plan; check overlap handling.
- Submit an IT issue, send a follow-up, edit, resolve and reopen; test 403/412/network failures.
- Request/cancel equipment, verify duplicate handling, and record a non-self owner decision. Confirm a member cannot write decisions directly.
- Edit source-list facts and revisit/Refresh. Prove real no-store REST behavior and genuine mid-read item changes separately from metadata noise.
- Check both themes, mobile/tablet/desktop, actual 1920x1080 keynote dimensions, short-height layouts, 200% zoom, trusted Escape, focus restoration and screen-reader behavior.
- Confirm actual SPA viewport bounds and host isolation without hiding SharePoint chrome or applying temporary page-wide CSS.
- Obtain final visual and supplied-media distribution approval, then rehearse the complete journey from the installed package.

## Version history

| Version | Date | Change |
| --- | --- | --- |
| 1.0.7 | 2026-12-30 | Corrected the solution name to `portal-employee-spa-solution` and rebuilt the production package with aligned component, solution and feature versions. |
| 1.0.6 | 2026-12-30 | Updated the solution name to `portal-employee-spa-side-solution` and rebuilt the production package with aligned component, solution and feature versions. |
| 1.0.5 | 2026-12-30 | Replaced em dashes in sample copy and empty chart values with ordinary punctuation; rebuilt the production package. Standardized package developer details to Contoso and the community home URL. |
| 1.0.4 | 2026-12-30 | Imported as `portal-employee-hub`, aligned to public SPFx beta and distributed with a ready-built package and three timed demos. Refreshed gallery exports omit the development-only banner without changing the imported archive; product/component IDs are preserved. Installed-tenant acceptance remains separate. |

## Architecture and implementation notes

[MsEmployeeHubSinglePageApplication.tsx](./src/MsEmployeeHubSinglePageApplication.tsx) is a thin supported bootstrap adapter with one persistent React root and disposal. [spfxTransport.ts](./src/infrastructure/spfxTransport.ts) adapts SPHttpClient. The reusable [MsEmployeeHub.tsx](./src/components/MsEmployeeHub.tsx) receives only application-owned site/user/document/transport/photo/layout contracts and optional shell-background/page-title callbacks, not SPFx context. [sharePointGutter.ts](./src/infrastructure/sharePointGutter.ts) and [documentTitle.ts](./src/infrastructure/documentTitle.ts) own the reversible host presentation changes.

Fluent UI v9 provides theme, controls, forms, progress and status components. Focused D3 scale/shape imports calculate React-owned SVG geometry. Styling and portals are application-scoped; no CDN font or remote media is required.

**Documented component exception:** dialogs use the browser's native modal `<dialog>` with Fluent controls and scoped Tab wrapping inside. Browser regression tests exposed retained `aria-hidden` state after a multi-stage Fluent dialog saved/unmounted. Native top-layer modality resolved the defect without document-wide attribute patches; trusted Tab containment/Escape, focus restoration, dirty-draft guards and repeated form flows are tested. The supported SharePoint/Edge target must pass the same installed checks.

The shared Saved destination consolidates the references' separate saved views. Real personal financial values and hard-coded balances were deliberately replaced by guidance; they do not belong in ordinary shared demo lists.

Supplied photography/motifs are bundled locally with provenance in [sources.json](./src/assets/sources.json); depicted people are not identified as fictional authors, employees or request participants. Natural Earth map attribution/public-domain metadata is retained in the SVG. The build includes production dependency license texts and upstream declarations in **Data & lists / Third-party software notices**, in addition to extracted JavaScript notices. This inventory is a superset of tree-shaken packaged code; SharePoint-provided framework terms and supplied-media distribution approval remain separate operator gates.

### Dependency advisories

The figures below are historical evidence from the original private-build candidate, not a
fresh audit of this public-beta import. Recheck advisories against the target registry when
planning a tenant pilot.

The refreshed 14 December 2026 production-only audit reports **zero vulnerabilities**. The full development tree reports **48 advisories (2 low, 44 moderate, 1 high, 1 critical)**. The critical development path includes `websocket-driver@0.7.5`, via the scaffold's Heft/Webpack development server (`sockjs`); it is not packaged into the app.

No forced framework downgrade, unreviewed transitive major override or audit suppression was applied. Preserve the supported SPFx release line; review build-tool updates with the scaffold owner. The fixture preview binds only to loopback. Do not expose development servers to untrusted networks. Re-run audits before publishing; the documented advisory state is not an approved waiver.

See the [installed-test checklist](#installed-test-and-keynote-checklist) before presenting the sample in a tenant.

## Support

All [sample issues and feedback](https://github.com/pnp/spfx-spa-samples/issues/new/choose)
are welcome, including setup, docs, demos, design and accessibility. Generic SPFx/framework
or SPA-model issues belong at [aka.ms/spfx/issues](https://aka.ms/spfx/issues).
Never include credentials, private tenant records or confidential employee details.

<img src="https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/samples/portal-employee-hub" />
