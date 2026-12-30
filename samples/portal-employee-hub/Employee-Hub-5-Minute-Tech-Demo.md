# Five minutes: trace one change through the SPA

**Audience:** SPFx developers and SharePoint administrators.  
**Question to answer:** How do three workspaces stay responsive without making the browser the source of truth?

**Prepare:** run the [local preview](README.md#build-and-local-validation) and open the source links below. Have the [release report](release-evidence.json) ready. Use the fixture for repeatable edits. Only show actual SharePoint network traffic in an authorized installation; the local adapter does not issue SharePoint HTTP requests.

## 0:00–0:45 · The host is deliberately small

**Show:** [SPA entry](src/MsEmployeeHubSinglePageApplication.tsx) beside [the React application](src/components/MsEmployeeHub.tsx). Switch from Home to HRWeb.

> “SPFx supplies the current web, user, regional time zone, authenticated client and photo provider. The SPA mounts one React root. React owns the workspace and the editor.”

Point to [the host contract](src/data/model.ts). Optional title and background callbacks keep those changes out of embedded instances.

## 0:45–1:35 · Inspect before creating

Open `http://127.0.0.1:5198/?setup` in a second tab. Compare [the schema](src/data/model.ts) and [the coordinator](src/data/provision.ts) with the consent summary. Toggle examples without starting setup.

> “A missing configuration with surviving lists is a recovery problem. A blank installation is a different case. Only after consent does setup acquire a conditional lease, create columns and verify the result.”

Point out the [sample generator](src/data/seed.ts). Examples use stable keys and real parent lookups, not a fallback array when reads fail.

## 1:35–2:35 · Measure a warm switch

Return to the populated local tab. Wait for the read timestamp. In the **local preview only**, run `window.fixture.calls.length` in DevTools. Select **News & stories → Culture → Today** within 15 seconds, then run the expression again. The counters should match unless an idle check intervened.

**Show:** [read scheduling](src/components/hooks.ts), [repository](src/data/repository.ts) and the [request-count test](tests/experience.spec.ts).

> “We reuse verified rows in this mounted application. One grouped metadata request compares list identity, user changes and count. A changed News list doesn’t require downloading the equipment catalog.”

Select **Refresh**. Explain that it bypasses the cooldown and checks access and schema again. HTTP reads still use `no-store`.

## 2:35–4:10 · Follow a conditional save

Open **TechWeb → My requests** and choose **Display connection needs a hand**. Select **Edit details**, append ` after docking` to the title, then **Review your details → Save changes → Open saved item**.

**Show:** [reader](src/components/Detail.tsx) → [editor](src/components/Editor.tsx) → [repository](src/data/repository.ts). Find `IF-MATCH` and the subsequent item read.

> “The editor starts from a fresh item. An outdated version must not overwrite a newer edit. The receipt follows read-back, and the next view reconciles the affected list.”

For a safe conflict demonstration use the [repository regression](src/tests/Repository.test.ts), not two people editing a live record.

## 4:10–5:00 · Show what ships

Open [the package audit](scripts/audit-package.cjs) and the release report. Identify `solutionId`, `componentId`, `javascript` and `sha256`.

> “The review harness and publication screenshots aren’t a production backend. We deploy one SPA package, then check which hashed JavaScript file the installed page actually loaded.”

**Rehearse:** run `npm test` and `npm run test:visual` in advance. If the preview is unavailable, use the [setup](assets/setup.png), [request review](assets/request-review.png) and [conversation](assets/conversation.png) captures. Reload the local tab to discard edits. In SharePoint, edits persist and require normal authorized maintenance.

[Return to the sample](README.md) · [Publication checks](docs/publishing.md)
