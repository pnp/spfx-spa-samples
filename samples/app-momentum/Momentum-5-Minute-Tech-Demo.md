# Five minutes | What happens when one card moves?

**Audience:** SPFx developers, Microsoft 365 platform owners and solution architects. **Goal:** trace a single user action from React to a SharePoint lookup and back to the chart.

Prepare the [FlowPilot project](docs/designer-rehearsal.md), the source files below and browser developer tools. An authorized SharePoint session is needed for real network evidence. The [local transport](review/service.ts) can demonstrate control flow but does not send SharePoint requests. Never project credentials, request digests or unredacted tenant responses.

| Time | Show and do | What to explain |
|---|---|---|
| 0:00–0:45 | Open the [SPA manifest](src/momentum-single-page-application.manifest.json) and [host](src/MomentumSinglePageApplication.tsx). | “This is a `SinglePageApplication`, not a full-width web part. The host resolves the current web and clients, mounts one React root, and disposes it.” |
| 0:45–1:40 | Compare [the consent screen](assets/setup.png) with [schema](src/data/schema.ts) and [provisioning](src/data/setup.ts). | “The wizard and the verifier use the same definitions. Six lists are required. Announcements adds one list and three fields. The owner approves actual counts before creation. A conditional lease protects setup across tabs.” |
| 1:40–2:30 | Open [Workboard](src/components/Workboard.tsx), then [validation](src/data/model.ts). Open the unassigned Backlog idea, choose Review and try Save. Cancel and discard the unsaved change. | “The first stage accepts a title. Moving forward requires an active teammate and a date. The roster stores a SharePoint person; Work points to the roster row. Display names are not keys.” |
| 2:30–3:30 | Show [saveWork](src/data/board.ts) and [the REST adapter](src/data/sharePoint.ts). Move **Review the mobile approval card** to Done. | “The save rechecks rights and the current item, writes with its actual ETag and reads it back. A stale writer must review the conflict. We don’t overwrite with a wildcard or store a second status string.” |
| 3:30–4:25 | Open [Progress](src/components/ProgressDashboard.tsx). Select Done. Compare the three matching tasks with [the calculation](src/data/progress.ts). | “Ordered stage IDs drive the bars and the completion ring. The final stage determines completion. The same task leaves the open-work buckets. There is no job copying KPIs into another list.” |
| 4:25–5:00 | Switch Board → Progress → Board, then use **Refresh**. Show the [automated checks](tests/journey.spec.ts). | “Warm views reuse verified memory. Background checks compare list versions. Force refresh bypasses those hints. Watch the difference between a metadata request and a download of list items.” |

**Verification cues:** In SharePoint, filter the network panel to `/_api/web/lists`. On unchanged, already loaded views, expect no repeated item downloads inside the 15-second cooldown. During a visible idle minute, expect a grouped version check. A task edit can legitimately read the specific item, rights, dependent metadata and changed Work rows. Do not promise zero network calls on every interaction.

**Reset and fallback:** return the card to Review. If the host is unavailable, show the [architecture map](docs/architecture.md) and run `npm run test:visual -- progress.spec.ts` from the sample root with Chrome installed and the preview port free. Identify that output as local tests, not an installed package test.
