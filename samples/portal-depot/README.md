# Depot Dispatch

**Where does the kit go, and which cases still need a receipt?** North Depot moved
returns from Bay 2 to Service Stores. The opening register says 38 of 41 receipts
matched. A colleague on the next shift needs the new instructions and the three
exceptions, not a tour of the intranet.

Depot Dispatch is a standalone **SharePoint Framework single-page application**.
It combines shift instructions, a personal handover notebook, news and employee
services in one responsive desk. In SharePoint, the records live in editable lists
on the site running the app. The two-depot edition is fictional and dated **2 December 2026**.

![North Depot desk showing the new Service Stores return point and the morning shift](assets/preview.png)

## Try the handover

| Employee question | What to show |
| --- | --- |
| Which receipt belongs to this case? | [Compare the three slips](assets/receipt-match.png). Only R-412 matches both LC-184 and LN-728. |
| Did I change the opening register? | [Check Return control](assets/return-control.png). Your queue drops to two; the published 38/41 stays intact. |
| What changes at another site? | [Switch to Quay in dark mode](assets/quay-dark.png). The drawing, return point, order and rota change together. |
| Can I take this to the counter? | [Prepare the Quay bench slip](assets/bench-slip.png). The app checks the edition before printing. |

All screenshots are from the labeled **local preview**, not a signed-in tenant.
See also [phone layout](assets/phone.png) and [first-use consent](assets/setup.png).

**Presenter scripts:** [5-minute business story](Depot-Dispatch-5-Minute-Business-Demo.md)
· [10-minute shift walkthrough](Depot-Dispatch-10-Minute-Demo.md)
· [5-minute technical demo](Depot-Dispatch-5-Minute-Tech-Demo.md).

**Build or explore:** [Local preview](#review-it-locally) · [Installation](#install-and-first-use-in-sharepoint)
· [Ready-built package](sharepoint/solution/portal-debot.sppkg)
· [Copy/paste test URL](#test-url-copypaste)
· [Architecture and list guide](docs/how-it-works.md) · [Gallery publishing](docs/publishing.md).

**Authoring context:** [Agentic creation guidance](agentic-creation-rules-spa.md)
· [Design and implementation ledger](todo.md). These documents retain the development
history; use the installation and build instructions below for the current package baseline.

## Review it locally

Use a supported [Node.js version](package.json) (for example, Node 22.14+ within 22.x).
This sample uses the public **SPFx `1.25.0-beta.0`** packages. The lockfile uses
public npm tarball URLs; no private feed or registry credentials are required.
Keep the SPFx packages on the same prerelease version and do not substitute a different rig.

```powershell
npm ci
npm run preview
```

Open [North Depot](http://127.0.0.1:4322/#home), [setup](http://127.0.0.1:4322/?setup=1)
or the [read-only handoff](http://127.0.0.1:4322/?setup=1&role=reader).
The preview mounts the same React application with isolated fixtures. No tenant is
contacted. Navigate within one tab to keep changes; reload to reset **only the preview**.
The controls below the footer can inject a failed read or change a closing price.
Use Refresh to see the result. Stop the preview with Ctrl+C.

Published gallery pictures omit the development-only yellow banner and fixture controls.
Run `npm run gallery:capture` to reproduce them; the running preview remains clearly identified
as isolated fictional data.

## Setup and recovery

For a **new demo site**, select **Generate sample content** before **Start provisioning**.
The default creates only the 27-list foundation and 28 operational rows (354 verified
operations). An eligible owner can also add the single fixed North/Quay edition from
the empty workspace later (114 illustrative rows; 468 operations including setup).
This is not a recurring data generator. Normal Ready visits never replace deleted items.
An interrupted edition requires renewed consent to retry its stable keys.

**Navigation and refresh:** each mount keeps immutable, verified display rows in memory.
Warm navigation reuses them for 15 seconds; visible idle checks run every minute.
Grouped list GUID, user-modification time and item-count checks avoid unchanged downloads.
Read and check times are separate. Refresh rechecks readiness and bypasses version hints.
Transient display failures label the earlier snapshot; access loss removes affected data.
Actual REST reads remain no-store. Save validation and setup do not trust display snapshots.

**Recovery:** check access and Site contents before assuming a list was deleted.
Restore the original from the Recycle Bin and choose **Check again**. Setup, lookup
parents and shared edition lists require restoration or reviewed migration. Only a single
missing author-private leaf with no inbound lookup may be reviewed for empty replacement.
Confirm only if recovery is unavailable: this changes its registered GUID and recovers
no deleted records. An unexpected replacement or foreign list is not adopted.

## Production build and tests

```powershell
npm test
npm run test:ux
npm run preview:build
npm run build
npm run inspect-package
```

The authoritative production command performs clean Heft test/compile/lint, bundles with webpack and then
packages [portal-debot.sppkg](sharepoint/solution/portal-debot.sppkg). This production package
is included for ready-built testing; intermediate build output remains ignored.
The inspection command reports archive size, SHA-256, JavaScript/media costs and
fixture-leak checks. Do not package stale output after changing source.

`npm run test:ux` uses installed Microsoft Edge in headless mode, starts/reuses the
loopback preview, crawls every reachable navigation URL and exercises the main workflows.
Open the generated `playwright-report/index.html` for screenshots and
journey results. These are isolated-fixture UI checks, not installed-tenant proof.

The optional animation-authoring script uses Pillow; normal development/build does
not require Python. The authored GIF/static poster are already bundled.

## Install and first use in SharePoint

**No local build required.** Download [portal-debot.sppkg](sharepoint/solution/portal-debot.sppkg)
(on GitHub, select **Download raw**) and follow the steps below. You do not need Node.js or
`npm ci` to try the included package. To change the source, rebuild and revalidate the package
using the production commands above.

1. Use an authorized app catalog and a destination web supporting beta SPFx SPAs.
   The tenant URL remains intentionally unconfigured; do not guess a destination.
   SPA tenant features roll out in early 2027; installing the preview packages alone does not
   enable them. Check the [official availability guidance](https://learn.microsoft.com/sharepoint/dev/spfx/single-page-applications/overview).
2. Upload the production package and deploy it using the approved catalog scope.
   Verify `CurrentVersionDeployed`, absence of catalog errors, and HTTP 200 with a
   JavaScript content type for the actual new hashed entry. Upload success is not enough.
3. Open the [copy/paste test URL](#test-url-copypaste) for the destination web, including any subweb.
4. First use inspects readiness without writes. A site collection administrator or
   member of the associated Owners group with Manage Lists and View/Add/Edit Items
   rights can consent to setup. Lists and any opted-in sample rows are created in
   this exact hosting web, not the tenant root.
5. After setup, edit application-owned lists through their normal views and use
   Refresh/revisit to read updated data. Later visits never silently reseed deletions.

### Test URL (copy/paste)

After deploying the package, copy this complete URL into your browser. Replace only
`https://contoso.sharepoint.com/sites/your-site` with the exact SharePoint web hosting
the app, including any subweb path:

```text
https://contoso.sharepoint.com/sites/your-site/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=f5fdf368-7d1d-40a2-a7ba-ed79a959f3ba&enableFeatures=SPFxStandaloneSinglePageApplications#home
```

Keep `componentType`, `componentId` and `enableFeatures` exactly as shown.
`componentId` is this SPA's component ID, not its solution/package ID; `#home` opens
the depot desk. Sign in with an account that can access the destination web.
This tests the deployed app, not localhost debugging or the fixture preview, and
does not bypass permissions or first-use provisioning consent.

The application does not create hosting pages, change the homepage, elevate permissions,
dispatch equipment technicians, post a TMS return, submit leave, or send support tickets.
An app-catalog publication issue is not permission to change tenant scripting policies.

For connected local development, set the exact destination URL in
[serve configuration](config/serve.json), trust the development certificate using the
supported Heft workflow, and run `npm start`. This is separate from the fixture preview.

## Data, privacy and recovery

- The [implementation guide](docs/how-it-works.md) maps the lists, seed volumes
  and calculations. Operational setup records are distinct from illustrative business rows.
- Production uses current-web SharePoint REST through `SPHttpClient`, the existing user
  session, checked responses, and fresh dependency-scoped reads. There is no offline
  business-data cache or runtime fixture fallback. Normal static asset caching is allowed.
- The frozen 2 December 2026 edition is illustrative. A recent SharePoint read does not
  make that report today's dispatch activity or a live market/HR feed.
- Seven own-created-item lists hold personal workspace work. Contribute-level users
  see their own records; administrators and Manage Lists users may access all records.
  Typical Members with Edit may also have those rights. Do not store confidential HR
  information, credentials, medical/customer details or bank data here.
- Saving private work also needs normal Edit Items access to its Setup manifest,
  ordinarily inherited from the site's Contribute permissions. Coordination stores
  only a run ID and lease timestamps, never private note bodies, keys or targets.
  Preserve RecordKeys during direct list editing; app reads explicitly reject duplicates.
- Setup uses unique keys and a conditional expiring lease. Retry reconciles partial
  completion and preserves existing values. A closed tab does not roll back created lists.
  Schema conflicts/damage require reviewed repair; never delete/recreate to hide failure.
- Reset view changes UI state only. Explicit removal of one's leave plan/bookmark is a
  separate action. Ready installations never automatically restore removed business rows.
- Regional settings are mapped to supported IANA zones; unsupported settings fail explicitly
  rather than silently using the browser's zone. Confirm zones before live provisioning.

## Assets and delivery limits

Reference imagery is bundled for this requested design implementation; confirm event/public
distribution rights before external publication. Roboto Condensed is the licensed substitute
for the reference's non-redistributable system display font. Its complete
[SIL OFL notice](src/assets/RobotoCondensed-LICENSE.txt) is retained and linked in the app.
No remote font/image/animation service is required.

The scaffold release line is deliberately preserved. Review development-tool advisories
before sharing a build environment; do not force an unsupported SPFx downgrade or upgrade.

## Version history

| Version | Date | Evidence |
| --- | --- | --- |
| 1.0.5.0 | 30 Dec 2026 | Updated the solution name to `portal-depot-spa-solution` and rebuilt the production package with aligned component, solution and feature versions. |
| 1.0.4.0 | 30 Dec 2026 | Replaced em dashes in UI copy, fixture text and prepared notes with ordinary punctuation; rebuilt the production package. Standardized package developer details to Contoso and the community home URL. |
| 1.0.3.0 | 30 Dec 2026 | Refreshed all seven gallery pictures with reproducible, banner-free exports; production package and application behavior are unchanged. |
| 1.0.3.0 | 29 Dec 2026 | Memory-only display cache, optional samples and restore-first recovery. 132 tests and 12 local Edge journeys passed, covering 89 preview URLs. Installed validation pending. |
| 1.0.2.0 | 14 Dec 2026 | Faster readiness checks and inspector focus fixes. 62 installed navigation URLs verified on a test site. |
| 1.0.1.0 | 14 Dec 2026 | JSON-light writes, ETag handling and private-list coordination. |

This sample is provided as-is. Verify permissions with separate accounts before a pilot.
For issues, include the version, route, preview or installed mode and sanitized steps.
Never attach credentials, private list contents or unredacted tenant screenshots.
All [sample issues and feedback](https://github.com/pnp/spfx-spa-samples/issues/new/choose)
are welcome here. Generic SPFx/framework or SPA-model issues belong at
[aka.ms/spfx/issues](https://aka.ms/spfx/issues).

<img src="https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/samples/portal-depot" />
