# SharePoint data and safe editing

[Back to the sample](../README.md) · [Architecture](architecture.md) · [Recovery](setup-and-deployment.md#recovery)

## Canonical inventory

Lists use prefix **ZavaClosingBell** and the ownership description
`Closing Bell application-owned list; schema 1.` Built-in fields such as Title, ID and Modified
are not counted as custom columns.

| List suffix | Custom fields | Indexed fields, including unique keys | Unique keys | Lookups | Initial items |
|---|---:|---:|---:|---:|---:|
| Setup | 15 | 1 | 1 | 0 | 1 |
| Portfolios | 8 | 1 | 1 | 0 | 1 |
| Valuations | 6 | 3 | 1 | 1 | 22 |
| Sleeves | 9 | 2 | 1 | 1 | 5 |
| Regions | 5 | 2 | 1 | 1 | 4 |
| Allocations | 5 | 2 | 1 | 3 | 20 |
| CapitalMovements | 6 | 2 | 1 | 1 | 1 |
| **Total** | **54** | **13** | **7** | **7** | **54** |

There are **53 business rows + 1 operational setup row**, not 54 business rows. Indexes and
unique constraints are field properties, not additional columns. The
[schema](../src/application/schema.ts) and [seed generator](../src/application/seed.ts)
are authoritative; setup progress counts 116 verified operations, not network requests.

### Shared conventions

- Domain lists have required, indexed, server-unique Text **SeedKey**. Do not edit stable keys.
- Child records use required, indexed **Portfolio** lookups to Portfolios. REST serializes them
  as `PortfolioId`; Allocations also uses `RegionId` and `SleeveId`.
- Currency is actual USD dollars with two decimals, not formatted millions.
- Number fields support up to five decimal places; versions and SortOrder use integer display.
- Percentage values are percentage **points**: `28` means 28%, not `0.28`.
- Reporting dates are fixed Q3 2026 date-only facts, serialized/read as UTC dates. They are not
  "today" calculations or browser-local task deadlines.
- New custom columns are included in editable default views. Extra user columns are not a
  reason to reset a compatible list.

## Field dictionary

### Setup

| Fields | Type / purpose |
|---|---|
| AppKey | Required unique indexed Text; `closing-bell`. |
| SchemaVersion, SeedVersion | Number; current supported value 1 for both. |
| State | Choice: Provisioning, Ready, Failed. |
| Step | Text; actual current/recovery stage. |
| RunId | Text; conditional setup owner. |
| LeaseExpires | DateTime instant; expiring setup lease, cleared on owned Ready/Failed updates. |
| CompletedAt | DateTime instant; verified completion. |
| LastError | Note; useful persisted failure detail, not credentials. |
| PortfoliosListId, ValuationsListId, SleevesListId, RegionsListId, AllocationsListId, CapitalMovementsListId | Text; original domain-list GUID bindings. These are configuration, not editable domain facts. |

### Domain lists

Each list below also has its shared SeedKey.

| List | Remaining custom fields |
|---|---|
| Portfolios | **Code** Text; **PeriodStart**, **PeriodEnd** date-only; **CurrencyCode** Choice (USD); **OpeningNAV** Currency; **StressShockPct**, **RiskBudgetPct** Number. |
| Valuations | **Portfolio** Lookup; **ValuationDate** indexed date-only; **PortfolioIndex**, **BenchmarkIndex**, **SortOrder** Number. |
| Sleeves | **Portfolio** Lookup; **ContributionBp**, **MandateLimitPct**, **FiveDayLiquidPct**, **SortOrder** Number; **IsCash**, **IsScenarioTarget** Boolean; **Narrative** Note. |
| Regions | **Portfolio** Lookup; **Longitude**, **Latitude**, **SortOrder** Number. |
| Allocations | **Portfolio**, **Region**, **Sleeve** required Lookup; **WeightPct** Number. Region/Sleeve are not configured as Restrict-delete relationships. |
| CapitalMovements | **Portfolio** Lookup; **MovementDate** date-only; **MovementType** Choice (Subscription, Redemption); **SignedAmount** Currency; **Description** Note. |

SortOrder affects ordering where queried; titles supply labels. Commentary fields are stored source
context, not a promise that every note appears in a chart. Do not change lookup targets, list GUID
bindings, keys or setup state as part of a business demo.

## Financial assumptions

| Measure | Definition / reference result |
|---|---|
| Portfolio return | Last portfolio index / first - 1 = **6.20%**. |
| Benchmark return | Last benchmark index / first - 1 = **4.80%**. |
| Excess | Difference in returns, in basis points = **140 bp**. Contributions must reconcile within 0.05 bp. |
| Investment gain | Opening NAV x portfolio return, rounded to cents = **$14.88m**. |
| Closing NAV | **$240m** opening + **$14.88m** gain + **$3.12m** quarter-end flows = **$258m**. |
| Allocation | Unique region/sleeve pairs, valid lookups, nonnegative weights totaling 100%. |
| Cap preview | Semiconductor weight **28% -> 25%**; **$7.74m** modeled transfer to cash. Cent apportionment reconciles exactly to NAV. |
| Stress | Isolated target-sector shock of 15%: held **$10.836m**, capped **$9.675m**; 4% NAV budget **$10.32m**. |
| Liquidity | Allocation-weighted five-day liquid share: **82.96% -> 83.38%** under the cap. |
| Winning intervals | Portfolio interval return exceeds benchmark for **11 of 21** sampled intervals, not equal-duration trading days. |
| Drawdown | Decline from each sampled running peak; portfolio trough approximately **-2.59%**. |

Valuations must be positive, unique and ascending and cover the configured period boundaries.
Exactly one cash sleeve and one non-cash scenario target with a mandate limit are required.
Only correctly signed quarter-end subscriptions/redemptions are supported. This is not a
general cash-flow-adjusted performance engine.

## A safe live-edit demonstration

Use an authorized disposable demo web and a prepared baseline. Business editing happens in
SharePoint; the application does not provide an investment-record editor.

1. In Data & definitions, open the Portfolios source list. Record the current **StressShockPct**.
2. If the agreed baseline is 15, change only that field to **10** and save normally in SharePoint.
3. Return to the app and select **Refresh SharePoint data** to bypass the cooldown.
4. With current weights, the modeled stress loss becomes approximately **$7.22m**. NAV and historical
   return stay **$258.0m** and **6.20%**. The capped loss becomes **$6.45m**.
5. Restore only the value you intentionally changed, after checking that nobody else edited it.
   Refresh and verify the original result. Do not reseed or reset lists.

If the source does not match the rehearsed baseline, use its actual figures or stop. Never overwrite
someone else's data to force keynote numbers. Endpoint-return edits need coherent paired attribution;
a one-field inconsistent return edit should produce an integrity warning, not a misleading chart.

## Scope and permissions

The lists are shared current-web storage, not author-private lists. Setup uses the signed-in user's
normal rights; no roster or UI role grants access. Readers need access to all dependencies used by
the dashboard. Setup checks effective Manage Lists plus View/Add/Edit Items again on submit.
Item/list ownership and original identities are checked before reuse, and no new tenant permissions
are requested.

Confirmed access loss, invalid facts or missing/replaced storage removes affected cached figures.
A transient request failure can retain clearly labeled older data. Follow
[recovery](setup-and-deployment.md#recovery), not an automatic delete/recreate routine.
