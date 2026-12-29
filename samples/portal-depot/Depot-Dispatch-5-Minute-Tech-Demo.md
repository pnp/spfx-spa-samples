# Five minutes: how a list-backed shift desk works

**Audience:** SPFx developers and SharePoint administrators. Prepare two tabs:
[first use](http://127.0.0.1:4322/?setup=1) and [the populated desk](http://127.0.0.1:4322/#home).
Start the [fixture preview](README.md#review-it-locally) first. For real request
counts, use an authorized installed site instead, with browser Network filtered to
`_api/web`. Do not display headers, cookies or personal records.

### 0:00–0:50 | One React entry, two environments

Show the [SPA host](src/DepotPortalSinglePageApplication.tsx) beside the
[preview entry](preview/main.tsx). Both mount [DepotPortal](src/components/DepotPortal.tsx).

> “The host supplies the current web and user. The page doesn’t know how to
> authenticate, and the production repository never falls back to the preview.”

### 0:50–1:50 | Inspect before writing

In first use, toggle **Generate sample content**, expand the list breakdown, then
cancel the choice. Show the [schema](src/data/schema.ts) and [coordinator](src/data/provisioning.ts).
Do not start a real installation during a five-minute presentation.

> “Empty setup is 27 lists and 28 operational records. A separate decision adds
> 114 fictional rows. An interrupted batch resumes by key; it doesn’t overwrite edits.”

### 1:50–3:00 | Make the network behavior visible

In the populated tab move from North to **My rota** and back within 15 seconds.
On an installed site, compare item requests before and after. Point out the
**Read** and **Checked** times. **Refresh** deliberately bypasses the cooldown.
In preview, show the [request-count tests](src/tests/data/display.test.ts) instead
of attributing in-memory operations to SharePoint.

> “An unchanged version check can cost one grouped request and no row downloads.
> A changed list is read again, then we check for edits during that read.”

### 3:00–4:10 | Change one fact

**Preview only:** note the closing price, use **Change fixture closing price** below
the footer, then **Refresh**. At the original baseline $67.83 becomes $68.83.
Open **Inspect data** and compare the last two closes with the chart. Escape should
return focus to the trigger. Use **Fail next fixture read**, Refresh and Retry to show
what happens when the previous good snapshot is older than the attempted check.

### 4:10–5:00 | Explain the safety boundary

Show [the repair tests](src/tests/data/provisioning.test.ts) and **Data & definitions**.

> “A missing list may mean a permission problem. Restore the original first.
> A replacement parent would have a different GUID. We offer empty replacement only
> for an eligible, independently rebuildable personal list after owner review.”

Never delete a live list for the demo. Close with the [implementation map](docs/how-it-works.md)
and [build instructions](README.md#production-build-and-tests).
