# Five minutes: from SharePoint records to a coherent decision view

**Audience:** SPFx and React developers. Follow the [business story](Closing-Bell-5-Minute-Business-Demo.md)
through the host, typed storage, calculations, D3 and data lifecycle. Use an approved Ready site;
do not reset its lists for a code walkthrough.
For a tenant-free version, run `npm run review`, open `http://127.0.0.1:4317/`, and use the
same source walkthrough. Explain the local transport and request-count regressions instead
of claiming its simulated traffic is authenticated SharePoint traffic.

## Timed walkthrough

| Time | Show | Verify / explain |
|---|---|---|
| 0:00-0:45 | Running SPA, then [host](src/DashboardSinglePageApplication.tsx) and [platform adapter](src/platform/createApplicationProps.ts). | The base class wires stable props/root/disposal. SharePoint transport and standalone navigation are narrow contracts, not a full context passed throughout React. |
| 0:45-1:40 | [Schema](src/application/schema.ts), [initial records](src/application/seed.ts), [repository](src/application/SharePointRepository.ts) and source lists. | Seven lists, 54 fields, 53 business + one operational row. Consent is the only initial write trigger. Filtered field detection, serialized creation, original list GUIDs and actual ETag/server time protect setup and resume. |
| 1:40-2:35 | [Pure model](src/application/model.ts), [D3 geometry](src/application/chartGeometry.ts), cap and cash trace. | The same validated financial inputs drive figures, geometry and evidence. D3 may mutate graph indexes; stable domain IDs stay separate. Cap is transient and never submits a trade. |
| 2:35-3:35 | Warm Overview/Decision lab navigation and a card inspector. Open the network panel scoped to current-web REST. | One per-instance verified memory cache. Inside 15 seconds, shared warm navigation needs no calls. An unchanged later check uses grouped metadata; changed lists alone reload. Detail loading/error/cancel is independent and never blanks the parent view. |
| 3:35-4:20 | Force Refresh and [recovery contract](docs/setup-and-deployment.md#recovery). | Force bypasses hints and rechecks access/schema. Transient errors label older verified data; access loss or missing/replaced storage hides affected data. Restore original configuration rather than adopting a new list by title. |
| 4:20-5:00 | [Tests](src/tests/Dashboard.test.tsx), [browser runner](scripts/check-ui.mjs), [archive audit](scripts/validate-package.ps1) and [evidence](assets/release-evidence.json). | 28 application tests and 35 fixture browser cases are not installed-release certification. Verify the uploaded bytes, catalog state, actual new JS and a fresh non-debug page before claiming deployment. |

## Useful commands

```powershell
npm test
npm run check:docs
```

In a separate rehearsal window after stopping the watcher, `npm run build` makes the production
package and audit. Do not replace generated debug output mid-demo. With the fixture-review server
running separately, `npm run check:ui` exercises the browser matrix.

For live debug, use [the approved setup flow](docs/setup-and-deployment.md#live-debug).
The actual loaded entry should be local HTTPS while REST goes to the approved SharePoint web.
For an installed demonstration, remove debug parameters and prove there are no localhost resources.

**Architecture close:** reusable React, a small SPFx adapter, typed lists, one financial model,
focused D3 and explicit data lifecycle. This is a standalone SPA, not a Copilot/Teams package,
an investment execution engine or a tested future web part.
