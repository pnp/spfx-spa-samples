# Architecture and data lifecycle

[Back to the sample](../README.md) · [Data model](sharepoint-data.md) · [Setup and deployment](setup-and-deployment.md)

## One experience, a thin SPFx host

| Layer | Responsibility | Source |
|---|---|---|
| SPA adapter | Stable dependencies, persistent React root, viewport layout, disposal. No business JSX or list orchestration. | [DashboardSinglePageApplication.tsx](../src/DashboardSinglePageApplication.tsx) |
| Platform | Authenticated SPHttpClient, current web/user, same-web URL guard, JSON-light requests, bounded read retries and standalone hash navigation. | [createApplicationProps.ts](../src/platform/createApplicationProps.ts) |
| React application | Consent/setup, view/scenario/appearance state, quiet refresh, independent details, focus and recovery. | [Dashboard.tsx](../src/components/Dashboard.tsx) |
| Repository | Typed schema checks, list GUID bindings, setup coordination, verified row snapshots, paging and consistency. | [SharePointRepository.ts](../src/application/SharePointRepository.ts) |
| Domain | Pure validation, returns, capital bridge, allocation, cent apportionment, stress and liquidity. | [model.ts](../src/application/model.ts) |
| Visuals | React-owned SVG, evidence tables and focused D3 layouts. | [Charts.tsx](../src/components/Charts.tsx), [chartGeometry.ts](../src/application/chartGeometry.ts), [ClosingBellView.tsx](../src/components/ClosingBellView.tsx) |

```mermaid
flowchart LR
  H[SPFx SPA] --> P[Typed site / transport / navigation props]
  P --> R[Reusable React application]
  R --> S[Repository and per-instance snapshots]
  S --> L[Current-web SharePoint lists]
  R --> M[Pure financial model]
  M --> C[React SVG and D3 geometry]
  M --> E[Evidence tables and narratives]
```

React's default layout is container-scoped. The SPA explicitly requests viewport layout to fill the
content viewport, including an otherwise empty SharePoint app-bar reservation. It does not remove
SharePoint chrome, change global body styles or force browser fullscreen. A future web part supplies
the same narrow contracts; this delivery does not implement or test that host.

## SharePoint owns the records

All business/configuration data lives in the current destination web. The typed
[schema](../src/application/schema.ts) and explicit-consent [initial records](../src/application/seed.ts)
are shared by setup and tests. The production read path never substitutes the initial arrays for
failed REST requests.

The six domain list GUIDs are stored in the Ready setup manifest. Ownership descriptions, list type,
schema/version, field constraints, lookup targets and default views are checked before use.
A replacement with the same title is not the original list. See
[restore-first recovery](setup-and-deployment.md#recovery).

## Cache and revalidation contract

One repository belongs to one mounted application. Its lifetime follows the current web ID/URL,
transport and user context. Verified rows and projections are held in memory only; no global singleton,
local/session storage, IndexedDB, service worker or offline snapshot stores business records.
Operational leases and write responses are not cached as business truth.

| Trigger | What happens | Recorded non-paged budget |
|---|---|---:|
| Cold entry | Inspect access, manifest, selected schema/default views and identities; read six domain collections. | 25 requests |
| Shared warm route/detail inside 15 seconds | Render verified data immediately. No repeated row downloads or schema scans. | 0 |
| Unchanged check after cooldown | One bounded, filtered list-metadata request. | 1 |
| One changed domain list | Grouped metadata, that scoped item collection, grouped consistency check. | Normally 3 |
| Explicit top-bar Refresh | Clear cached rows, bypass cooldown/hints, recheck access/schema and read current rows. Keep UI selections. | 25 |
| Visible, online idle application | One scheduler checks every 60 seconds; focus, visibility and reconnection coalesce at 15 seconds. | Unchanged check above |

These are request counts from automated fixtures for this dataset, not latency or p95 promises.
Paging, retries, changed setup metadata and additional dependencies can increase them.

Version hints combine **list GUID + LastItemUserModifiedDate + ItemCount**. The ordinary
`LastItemModifiedDate` also changes for schema/background work and is not sufficient.
Only changed/missing/invalidated collections are fetched. Version hints are checked again after
item reads, and domain validation must pass before publishing a coherent generation. Continually
changing data gets a bounded retry and an explicit error, not a mixed snapshot.

Requests remain HTTP no-store. Cancellation and generations prevent older work from repopulating
an invalidated cache. Rows handed to consumers are mapped independently; charts must not mutate
the repository's shared records. Presentation-only filtering, theme, hover and scenario changes
recompute locally.

### Non-disruptive refresh

- Cold or unseen dependencies use a stable loading state.
- Warm checks keep the last verified figures, selection, focus and chart DOM mounted.
- A transient failure labels the figures **Showing older data**, with error and retry.
- Confirmed access loss, missing/replaced storage or invalid data clears affected figures and
  exposes recovery. Previously read data is not authority to write or proof of continuing access.
- The footer separates the data-read time from the successful check time.
- Data/readiness work has a cancellable 30-second deadline. Hidden/offline ticks are skipped,
  setup pauses checks and disposal removes timers, listeners and requests.

## Evidence is a separate data surface

An inspector does not set the dashboard's loading/error state or replace its dataset.
It can show verified evidence immediately while checking only its dependencies. Focus return targets
the active detail. Closing cancels its pending reads and restores the trigger's focus. Retry belongs
to that dialog; dirty edit handling is not claimed because business editing is in SharePoint lists.

| Detail | Required lists |
|---|---|
| Performance, return/excess return, winning intervals | Portfolios, Valuations |
| Net assets and capital bridge | Portfolios, Valuations, CapitalMovements |
| Attribution | Portfolios, Valuations, Sleeves |
| Geographic capital, Sankey, allocation, cash, liquidity and stress | All six domain lists |
| Complete Data & definitions | All six domain lists |

The wider dependency set preserves validated NAV, cent rounding and relationship checks rather
than mixing fresh rows with stale parent totals. Definitions and formatting are shared with the
main view through [evidence factories](../src/components/ClosingBellView.tsx).

## D3 without a second UI owner

The sample imports `d3-scale`, `d3-shape` and `d3-sankey`; React renders the resulting SVG and owns
selection/state. Domain IDs are retained independently because D3 assigns mutable layout indexes.
The [geometry tests](../src/tests/Dashboard.test.tsx) check changed ribbon paths/widths, not just
whether an SVG exists. Browser fixtures mutate coherent source-shaped records and verify performance,
Sankey, rings, map markers, attribution, stress and sparklines.

The world map is illustrative context; its exposure markers and weights are data-driven.
Every chart has exact evidence and a textual explanation. Scenario controls change modeled
allocation only, not saved holdings, historical observations or trades.

## What this sample does not provide

- No Copilot agent/component, Teams package, web part, backend service or Graph dependency.
- No trading, market-price feed, automatic source normalization or financial certification.
- No in-app business CRUD, private-row authorization model, background reseeding or destructive reset.
- No claim that local fixtures prove real permissions, fresh-site provisioning or installed packages.

See the [delivery tracker](../todo.md) for the evidence boundary and outstanding release gates.
