# Inside Depot Dispatch

[Back to the sample](../README.md) · [Technical walkthrough](../Depot-Dispatch-5-Minute-Tech-Demo.md)

The application serves a fictional edition, not a live dispatch feed. A fresh
SharePoint read means the app has checked the site's list data. It does not change
the date of the shift, issue equipment or update an external register.

## Follow one receipt

1. [Route dependencies](../src/ui/routes.ts) select the opening snapshot, exceptions,
   candidate receipts and the current author's matches. The dashboard also needs the
   depot preference. Full article sections wait until a reader or search needs them.
2. [Return control](../src/components/Operations.tsx) compares the case **and** loan.
   LC-184 / LN-728 accepts R-412, not the similarly named LN-728B receipt.
3. [Repository writes](../src/data/repository.ts) check rights, stable keys, current
   relationships and the record version. A saved match is read back before confirmation.
4. [Domain calculations](../src/ui/domain.ts) recompute the notebook. The opening gap is
   `41 - 38 = 3`; one valid personal match leaves two. No code promotes the shared
   tally to 39/41. A changed source can make a previously saved match invalid.

## Where the 27 lists fit

The [canonical schema](../src/data/schema.ts) defines typed fields, lookups, indexing
and ownership. The [edition generator](../src/data/seeds.ts) supplies initial content
only. Open **Data & definitions** in SharePoint for links to the current web's lists.

| Area | List keys | Initial business rows with samples |
| --- | --- | ---: |
| Site and shift | Settings, Depots, Contacts, ReturnOrders, Rota, Notices | 17 |
| Returns | ReturnSnapshots, ReturnExceptions, ReceiptCandidates | 22 |
| News, tools and diary | Articles, ArticleSections, Events, Tools | 52 |
| Canteen | Dining, Menus | 12 |
| Illustrative people services | EmployeeSamples, PayStatements, ServiceDesks | 6 |
| Treasury | ShareCloses | 5 |
| Personal work | HandoverMatches, EquipmentIssues, UserPreferences, UserSelections, LeavePlans, HelpNotes, PreparedSlips | 0 |
| Installation | Setup | 0 business; 1 coordinator + 27 list registrations |

**Total:** 114 optional business rows, separate from 28 operational records.
Never edit `RecordKey`, list registrations or lease fields to reset a demo. Use
the typed business columns for editorial changes. A changed return order can
invalidate a prepared slip even if the depot name stays the same.

## What happens on entry and save

The [host adapter](../src/infrastructure/services.ts) resolves the web, user and
regional settings. [Provisioning](../src/data/provisioning.ts) checks ownership,
schema, default views and registered GUIDs without writing during inspection.
Setup requires explicit consent, verified ownership and effective rights.
Schema changes are serialized; expiring conditional leases coordinate writers.

The [display cache](../src/data/display.ts) is bounded by whole-list dependencies
for one mounted session. [The read hook](../src/ui/useFresh.ts) keeps the current
view mounted during checks. Version hints combine list GUID, item count and
`LastItemUserModifiedDate`. They help decide what to download; they are **not**
write authorization. Writes invalidate the affected snapshot before and after
the attempt, even when a response is lost. Edit conflicts require a fresh review.

The seven personal lists use native own-item restrictions and explicit author filters.
SharePoint disallows unique columns with that read policy, so the app coordinates
their indexed keys through [manifest leases](../src/data/itemLease.ts). A direct list
edit bypasses app coordination. Administrators and list managers can see other
authors' records; this is not a confidential case repository.

## Troubleshooting a rehearsal

| Symptom | Check first |
| --- | --- |
| Setup screen instead of a dashboard | Confirm the web URL and whether an edition was selected. Empty setup is intentional. |
| Missing or inaccessible list | Check access, Site contents and the Recycle Bin. Restore the original; **Check again** does not write. Never create a lookalike parent by title. |
| Old script or broken images | Open a fresh non-debug tab. Compare its loaded entry with `npm run inspect-package`; verify media come from the catalog, not localhost. |
| Personal save fails | Check item rights on the target and Edit Items on its Setup registration. Refresh before retrying an uncertain write. |
| Unsupported date or regional setting | Check [the time-zone mapping](../src/infrastructure/timeZones.ts). Do not silently substitute browser time. |
