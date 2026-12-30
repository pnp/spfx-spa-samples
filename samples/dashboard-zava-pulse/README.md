# Closing Bell

**A strong quarter. One concentrated bet. See the evidence before celebrating.**

Closing Bell is a SharePoint Framework single-page application for an investment committee review.
Follow portfolio performance, trace capital from regions to sleeves, and preview a sector cap
without changing holdings or rewriting history. The charts, exact figures and explanations use
editable SharePoint list records, not a second set of dashboard constants.

![Closing Bell Overview in dark mode, with portfolio KPIs, performance, geography, capital flows and risk](assets/preview.png)

*Captured from the working local fixture review with illustrative Q3 2026 records. The production
application reads the current SharePoint web; the fixture review does not contact a tenant.*

> **Preview sample:** public SPFx **1.25.0-beta.0**, React **18.3.1**, package **1.0.6.0**.
> This standalone SPA requires a tenant that supports the preview component type. It is an
> educational investment-review experience, not a market feed, trading system or certified
> financial product. Gallery URLs target `pnp/spfx-spa-samples`, folder `samples/dashboard-zava-pulse`.

## A five-minute investment committee story

| Question | Show | What the audience learns |
|---|---|---|
| Was it a good quarter? | **$258.0m** closing assets, **+6.20%** portfolio return and **+140 bp** excess return. | Understand the quarter before drilling into individual observations. |
| Where is the concentration? | Trace capital from issuer regions into the **28%** semiconductor sleeve. | Ribbon widths, allocation and attribution describe the same underlying records. |
| What would a 25% cap change? | Preview **$7.74m** cash and modeled stress loss falling from **$10.84m** to **$9.68m**. | Compare an allocation scenario without changing NAV, historical returns or SharePoint holdings. |
| Can we inspect and change the evidence? | Open a card's exact table; change an approved risk assumption in its source list and refresh. | The interface stays responsive while SharePoint remains the source of truth. |

Use the [five-minute business demo](Closing-Bell-5-Minute-Business-Demo.md), the
[ten-minute guided journey](Closing-Bell-10-Minute-Demo.md), or the
[five-minute developer walkthrough](Closing-Bell-5-Minute-Tech-Demo.md).

The [agentic creation guidance](agentic-creation-rules-spa.md) and [delivery tracker](todo.md)
retain the authoring context and development history.

## Explore the experience

| Overview: light | Decision lab: dark |
|---|---|
| ![Closing Bell Overview in light mode](assets/overview-light.png) | ![Decision lab with valuation inspection, attribution and the selected sleeve's risk](assets/decision-lab.png) |

**[First use](assets/setup.png)** introduces the site, persisted sample records and permissions before
any write. **[The cap and cash trace](assets/cap-cash-trace.png)** connects the allocation decision to
capital flows. All publication images show the actual local React application with labeled fixtures,
not mockups or evidence of installed tenant behavior.

- **Overview:** four KPIs, seven analytical panels and three operating signals.
- **Decision lab:** valuation inspection, growth/drawdown, attribution and a selected-sleeve risk desk.
- **Exact evidence:** card, KPI and signal dialogs with calculation basis and source-list links.
- **Polished first use:** consent, bundled animation/static alternative, verified progress and safe resume.
- **Fast repeat use:** per-app memory snapshots, selective background reads and a visible force refresh.
- **Accessible presentation:** light/dark themes, keyboard inspection, Escape/focus restoration,
  responsive layouts, reduced motion and application-scoped fullscreen.

## Run it against SharePoint

**No local build required.** Download
[dashboard-zava-pulse.sppkg](sharepoint/solution/dashboard-zava-pulse.sppkg)
(on GitHub, select **Download raw**), upload it to your approved App Catalog and
[verify deployment](docs/setup-and-deployment.md#installed-package).
Then open the [copy/paste test URL](#test-url-copypaste).
You do not need Node.js or `npm ci` to try the included package. Tenant preview support,
site permissions and first-use consent still apply.
SPA tenant features roll out in early 2027; installing the preview packages alone does not
enable them. Check the [official availability guidance](https://learn.microsoft.com/sharepoint/dev/spfx/single-page-applications/overview).

### Build or debug from source

1. Use a Node.js release allowed by [package.json](package.json) and a tenant supporting this SPFx
   preview. Keep all framework packages on the scaffold's exact release line.
2. From this sample folder:

   ```powershell
   npm ci
   Copy-Item config\serve.example.json config\serve.json
   ```

3. Configure the **local, ignored** serve file for your approved web, then follow
   [live debug setup](docs/setup-and-deployment.md#live-debug).
4. For an installed sample, run `npm run build`, upload the generated
   `sharepoint\solution\dashboard-zava-pulse.sppkg` to the approved app catalog and
   [verify publication](docs/setup-and-deployment.md#installed-package).
   Then open the [copy/paste test URL](#test-url-copypaste) below.

### Test URL (copy/paste)

After deploying the package, copy this complete URL into your browser. Replace only
`https://contoso.sharepoint.com/sites/your-site` with the exact SharePoint web hosting
the app, including any subweb path:

```text
https://contoso.sharepoint.com/sites/your-site/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=f3c13acf-fd55-4dd5-ab90-7258e92248db&enableFeatures=SPFxStandaloneSinglePageApplications
```

Keep `componentType`, `componentId` and `enableFeatures` exactly as shown.
`componentId` is this SPA's component ID, not its solution/package ID.
Sign in with an account that can access the destination web.
This tests the deployed app, not localhost debugging or the fixture review, and
does not bypass permissions or first-use provisioning consent.

No hosting page is created and the site's homepage is not replaced. The source adapts the authenticated
SPFx current-web context; it does not hard-code a production tenant.

### First use, persistence and permissions

Select **Start provisioning** only on an approved test web. This sample's consent explicitly includes
its illustrative investment records: **7 lists**, **54 custom fields**, **53 business rows** and
**1 setup row**. Currency, dates, percentages and relationships remain editable in proper fields.
Setup needs effective **Manage Lists + View/Add/Edit Items** rights; it is not an owner-membership check.
There is no service account, Graph permission request or privilege elevation.

Ready visits do not reseed or overwrite edits. Missing configuration, a replaced list or incompatible
schema triggers **restore-first recovery**, not a site reset. See the
[data dictionary and safe editing guide](docs/sharepoint-data.md) and
[setup/recovery instructions](docs/setup-and-deployment.md#recovery).

### Prefer a tenant-free UX review?

```powershell
npm run review
```

Open [Overview](http://127.0.0.1:4317/),
[first use](http://127.0.0.1:4317/?setup), or the
[setup permission state](http://127.0.0.1:4317/?setup&denied).
The page is labeled **LOCAL FIXTURE REVIEW**.
This harness renders the real React experience with simulated REST. It does **not** validate
SharePoint permissions, provisioning or installed packages. Stop it after review.

## How it works

```text
SPFx SPA adapter
  -> reusable React application
     -> scoped repository and verified memory snapshots
        -> current-web SharePoint REST
     -> shared financial calculations
        -> React-owned SVG with focused D3 geometry
```

The [SPA entry](src/DashboardSinglePageApplication.tsx) only wires dependencies, mounts and disposes
React. The [repository](src/application/SharePointRepository.ts) owns schema inspection, safe setup,
list identity and consistent snapshots. [Pure calculations](src/application/model.ts) drive charts,
tables and narratives together.

Warm shared navigation inside the 15-second cooldown makes **zero requests**. Unchanged checks use
one grouped metadata request; a changed list normally adds only its item collection and a consistency
check. One visible/online 60-second scheduler handles background work. API calls remain no-store;
no business rows are persisted in browser storage. Details load/check independently without
blanking the dashboard. Force Refresh bypasses hints and rechecks access/schema.

Read the [architecture and request contract](docs/architecture.md). This sample uses native React
controls, scoped SCSS and focused D3 modules; it does not claim a Fluent UI v9 dependency that is
not installed. A future web part can mount the same application contracts, but no web part,
Copilot component, Teams app or separate backend ships here.

## Build, tests and evidence

```powershell
npm test
npm run build
npm run check:docs
```

With the local review server running separately, `npm run check:ui` exercises responsive layouts,
both views/themes, evidence/focus, chart mutations, setup, caching and recovery.
**Recorded baseline: 28 application tests and 35 browser cases passed.** Browser cases use
simulated REST. Authenticated source/debug checks and installed-release checks are tracked separately.

[Release evidence](assets/release-evidence.json) records the current production package fingerprint.
The [delivery tracker](todo.md) distinguishes local, authenticated debug, installed and final
presentation gates. The production `.sppkg` is included for ready-built testing.
Intermediate build output, logs, tenant-specific local settings and tenant-bound test
utilities are not part of the publication set. Rebuild and revalidate the package whenever
application source changes.

## Version history

| Version | Date | Change |
| --- | --- | --- |
| 1.0.6.0 | 2026-12-30 | Updated the solution name to `dashboard-zava-pulse-spa-solution` and rebuilt the production package with aligned component, solution and feature versions. |
| 1.0.5.0 | 2026-12-30 | Revalidated the existing production package, 28 application tests and 35 fixture browser cases; exposed business, technical and extended demo flows in the gallery. Standardized package developer details to Contoso and the community home URL. Installed-tenant acceptance remains separate. |

## Publish or adapt this sample

- [Publishing checklist and gallery metadata](docs/publishing.md)
- [Setup, live debug, installation and recovery](docs/setup-and-deployment.md)
- [Typed lists, finance assumptions and a safe live edit](docs/sharepoint-data.md)
- [Architecture, D3 and caching](docs/architecture.md)
- [Screenshot provenance and third-party notices](assets/README.md)

Review the destination URLs in [sample metadata](assets/sample.json) before gallery submission.
Confirm the destination repository's source license and redistribution rights for supplied branding
and screenshot artwork. Space Grotesk's [OFL notice](src/assets/license-space-grotesk.txt) is already
included in source and the production package. This publication draft does not grant rights to
third-party branding.

## Support

All [sample issues and feedback](https://github.com/pnp/spfx-spa-samples/issues/new/choose)
are welcome, including setup, docs, demos, design and accessibility.
Generic SPFx/framework or SPA-model issues belong at [aka.ms/spfx/issues](https://aka.ms/spfx/issues).
Use only fictional financial records and sanitized reproduction steps.

<img src="https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/samples/dashboard-zava-pulse" />
