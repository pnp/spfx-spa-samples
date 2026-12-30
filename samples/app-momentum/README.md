# Momentum

**A Microsoft 365 project workspace that lives with the team's content.** Capture an idea with a title. Give it an owner and a date when it moves forward. When someone asks what's holding up the launch, open the chart and show them the tasks.

[Ready-built package](sharepoint/solution/app-momentum.sppkg) · [Test URL](#test-url-copypaste) · [Try it locally](#try-it-locally) · [Five-minute demo](Momentum-5-Minute-Business-Demo.md) · [Technical walkthrough](Momentum-5-Minute-Tech-Demo.md)

![FlowPilot in Momentum: a four-stage board, ten tasks and four dated checkpoints](assets/preview.png)

## Summary

Momentum is a **SharePoint Framework single-page application** built with React 18, TypeScript, Fluent UI v9 and D3. Each SharePoint web hosts one project. The app provisions its own lists after owner confirmation and uses the signed-in person's access. It doesn't replace the site homepage, require a separate backend or package a web part.

The pictures show the running **local review** with fictional people and a fictional product called FlowPilot. Momentum tracks the team's work to launch FlowPilot; it does not process purchase requests or execute approvals.

## Try the ready-built package

Download [app-momentum.sppkg](sharepoint/solution/app-momentum.sppkg). On GitHub, select
**Download raw**. No Node.js installation or local build is required to try this package.

1. Use an approved test web and an authorized App Catalog operator. SPFx SPA tenant features
   roll out in early 2027; installing the preview packages alone does not enable them.
   Check the [official availability guidance](https://learn.microsoft.com/sharepoint/dev/spfx/single-page-applications/overview).
2. Deploy the package at the approved scope and review its delegated Graph
   `User.ReadBasic.All` request for directory search/photos. The [pilot guide](docs/pilot-install.md)
   explains permissions and the narrower site-user fallback.
3. Open the [copy/paste test URL](#test-url-copypaste). Opening the app does not create lists;
   review the setup destination and consent before provisioning.

The [creation guidance](agentic-creation-rules-spa.md), [delivery history](todo.md) and
[design references](design) are retained as authoring context. Use this README for the current
package and public SPFx baseline.

## Try it locally

From the folder containing [package.json](package.json), use a supported Node.js version and an npm registry with the pinned SPFx preview packages:

```powershell
npm ci
npm run preview
```

Open **[http://127.0.0.1:5287](http://127.0.0.1:5287)**. No Microsoft 365 sign-in is needed. Keep the terminal open; stop with Ctrl+C. Local data stays in memory and **reload resets it**. This is the real React interface backed by a simulated service, not an authenticated SharePoint test.

1. Select **Set up project**. Name it **FlowPilot**, choose dates around today and enter *One request. One clear decision.* as the mission.
2. Choose **Relay**. Keep Alex Quinn and search for **Bea** to add a second fictional teammate.
3. Keep the four default stages. Add two or more milestones inside the project window.
4. On **Announcements & review**, turn on **Enable announcements** and **Generate sample content**. Leave **Include 5 sample announcements** checked. Review the counts and select **Start provisioning**.
5. Open **Progress → See blocked work**. Then move **Review the mobile approval card** from Review to Done. Completion changes from **20% to 30%**; the milestones do not move.

For a repeatable setup with exact dates and the full walkthrough, use the [presenter’s rehearsal guide](docs/designer-rehearsal.md). Try [limited access](http://127.0.0.1:5287/?role=member) or [an interrupted setup](http://127.0.0.1:5287/?interrupt=1) in separate tabs.

### Debug in SharePoint

For authenticated local debugging, first make the package available on an authorized test site.
Start the HTTPS development server on port **4340**:

```powershell
$env:SPFX_SERVE_TENANT_DOMAIN = 'contoso.sharepoint.com'
npm start -- --nobrowser
```

Replace the example tenant and site below with your destination web, open the URL and choose
**Load debug scripts** only for your trusted local build:

```text
https://contoso.sharepoint.com/sites/your-site/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=7e7c0f93-0b9f-41d1-a827-4a526b5fa0f6&enableFeatures=SPFxStandaloneSinglePageApplications&debugManifestsFile=https%3A%2F%2Flocalhost%3A4340%2Ftemp%2Fbuild%2Fmanifests.js&debug=true&noredir=true
```

The included **Momentum: SharePoint local debug** VS Code task runs the same command.
Keep the server running while testing. This mode uses real site lists and the signed-in user's
permissions, unlike the local review. Stop the watch task before a clean production build.
Use the non-debug URL below to verify the packaged release.

## Test after App Catalog deployment

### Test URL (copy/paste)

Once the package is deployed and available on your target site, open a **fresh browser tab**.
Replace only `https://contoso.sharepoint.com/sites/your-site` with the exact destination web,
including any subweb. Keep the path and all three query parameters unchanged:

```text
https://contoso.sharepoint.com/sites/your-site/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=7e7c0f93-0b9f-41d1-a827-4a526b5fa0f6&enableFeatures=SPFxStandaloneSinglePageApplications
```

`componentType=SinglePageApplication` selects the SPA host. `componentId` is the ID from [Momentum's component manifest](src/momentum-single-page-application.manifest.json), not the solution ID.
`enableFeatures=SPFxStandaloneSinglePageApplications` selects the preview host feature; it does
not grant access or enable a feature unavailable in your tenant.

**Test the deployed package, not localhost.** Omit `debugManifestsFile`, `debug` and `noredir`. Momentum should open the Board on a configured site or show setup guidance on a new site. Opening the URL does not create lists. See the [pilot guide](docs/pilot-install.md) for deployment and verification steps.

## One project, five views

| View | What you can do |
|---|---|
| [Board](assets/preview.png) | Capture ideas, search by title, label or person, and filter to **My work**. Drag a card or edit **Status**. High, blocked and overdue indicators can appear together. |
| [Roadmap](assets/roadmap.png) | Edit dated checkpoints. Milestones describe the schedule; stages describe the state of work. The two do not need to match. |
| [Brief](assets/brief.png) | Edit the mission once and see it on the Board. Check the project dates, next milestone and active roster. |
| [Progress](assets/progress.png) | Inspect completion, stages, deadlines and open assignments. Select a segment for the exact tasks or **Data & definitions** for the calculation. |
| [Announcements](assets/announcements.png) | Publish and edit short project-wide updates. The optional tab counts published items, not unread messages. No email or SharePoint news page is created. |

![The dark dashboard reconciles all ten tasks with eight open assignments and two blockers](assets/progress.png)

| [Plan the launch](assets/roadmap.png) | [Explain the decision](assets/work-item.png) |
|---|---|
| ![Four milestones along the project calendar](assets/roadmap.png) | ![The integration task needs a test mailbox](assets/work-item.png) |
| [Choose a visual identity](assets/themes.png) | [Review before writing](assets/setup.png) |
| ![Relay, Forge, Form and Pulse theme choices](assets/themes.png) | ![Owner review of configuration and exact record counts](assets/setup.png) |

### On a phone

<img src="assets/phone.png" width="270" alt="Compact FlowPilot board showing a stage picker, Add work and three in-progress tasks">

At 680 px of available app width or less the Board starts compact unless you have already chosen **Expand** or **Collapse**. That choice is personal to the current browser session and survives switching views and reloading. Use the stage picker and arrows, or **Expand** to see the campaign. Tap a card, change **Status** and save. The Board follows the card. Editors scroll independently of their action buttons. Tablets keep horizontally scrollable columns; wider screens accommodate five stages without squeezing the cards.

### Settings, data and recovery

- **Project settings** previews Relay, Forge, Form or Pulse on the current page. Cancel or Escape discards the preview. Saving the brand changes it for the project. Light, dark and device appearance are personal to the session.
- **Sample content** is off by default. A site owner can also generate it later, preview assignments and shuffle them. In SharePoint, each confirmed batch adds **10 real tasks** and optionally **5 announcements** to shared lists. Use **Retry batch** to finish an interrupted request rather than starting a second batch.
- **Refresh** checks the site immediately. Otherwise the app reuses in-memory data and checks for changes every minute while visible and idle. Returning to a tab can trigger a check after a 15-second cooldown. This is not push synchronization. A transient error leaves a warning on the last successful view.
- **Board status** always occupies the same space just above the columns. It shows when items are loaded, changes are saving, the board is refreshing or an update needs attention. Saving and refreshing show a spinner and progress cursor and temporarily disable conflicting work actions. Success, errors and empty-filter messages use the same strip without moving the board. A failed refresh offers **Retry refresh** and keeps the last successful data visible.
- **Deleted a list?** Check access and the Recycle Bin first. Restore the original, then select **Check again**. Re-provisioning eligible empty storage does not restore its items. See [recovery and permissions](docs/pilot-install.md#recovery).

## Compatibility and prerequisites

| Area | Requirement |
|---|---|
| Framework | SPFx **1.25.0-beta.0**; see [package.json](package.json) and [component manifest](src/momentum-single-page-application.manifest.json). This is a preview sample, not a generally available release. |
| Toolchain | Node 22.14+ within 22, 24.12+ within 24, or 26.x. Development used Node 26.13.0 and npm 11.20.0. Browser tests and gallery capture use Google Chrome. |
| SharePoint | A SharePoint Online tenant supporting this SPA preview, an authorized test web and an appropriate owner account. Local review does not require a tenant. |
| Directory | Delegated Graph `User.ReadBasic.All` for directory search and photos. If unavailable, use permitted site-user search and initials. Selecting someone never grants site access. |

**Live pilot:** follow the [installation and verification guide](docs/pilot-install.md) before deploying. The SPA uses `PortableComponent.aspx` in the destination web. The package is not an installed-release claim. Confirm beta availability and current dependency advisories before sharing with a tenant.

**Dependency status:** the pinned preview dependency tree has unresolved npm advisories.
The runtime-only audit could not complete because of registry errors. This patch keeps the
framework baseline unchanged and does not claim a clean security audit. See the
[release evidence](assets/release-evidence.json) for the recorded results and limits.

## Demo scripts

| Time | Audience | Story |
|---|---|---|
| [5 minutes](Momentum-5-Minute-Business-Demo.md) | Project sponsors and team leads | Which two tasks are blocked, and what can still ship? |
| [5 minutes](Momentum-5-Minute-Tech-Demo.md) | SPFx and Microsoft 365 developers | Follow a task from React to a typed list row and back to the chart. |
| [10 minutes](Momentum-10-Minute-Demo.md) | Mixed audience | Configure a project, triage work on a phone and communicate the launch decision. |

## How it works

The [SPA host](src/MomentumSinglePageApplication.tsx) adapts the current web, identity, Graph client and SharePoint transport. [Momentum](src/components/Momentum.tsx) owns the React experience. [Schema](src/data/schema.ts) and [setup](src/data/setup.ts) drive the wizard, initial records and recovery. [Work](src/data/board.ts) and [progress calculations](src/data/progress.ts) use the same records, not copied KPI values.

See [architecture and data flow](docs/architecture.md), the [field dictionary](design/sharepoint.md), [local review transport](review/service.ts) and [FlowPilot generator](src/data/samples.ts).

## Build and verify

```powershell
npm run build
npm run test:visual
npm run gallery:check
```

Stop the local preview before the browser suite uses its port. Stop Heft watch before a clean build in the same folder. `npm run build` runs Heft compile, lint, unit tests and webpack packaging.
The production [app-momentum.sppkg](sharepoint/solution/app-momentum.sppkg) is included for
ready-built testing; other build output stays ignored. Rebuild and verify the binary whenever
application source or bundled media changes. Browser tests use local fictional data and include
touch emulation, not physical-device certification.

The build refreshes [production dependency notices](src/assets/third-party-notices.json) and
includes the available full license texts and disclosed upstream declarations as a content-hashed
file in the `.sppkg`, alongside extracted JavaScript copyright notices. This inventory is a
superset of the bundled code; framework terms and supplied artwork permissions remain separate.

For contributors: [gallery metadata](assets/sample.json) · [local build evidence](assets/release-evidence.json) · [refresh the screenshots and prepare a pull request](docs/publishing.md).

## Version history

| Version | Date | Change |
|---|---|---|
| 1.0.3 | 2026-12-30 | Remembered the board layout for the browser session and added a stable status strip with loading feedback, guarded work actions, refresh recovery and desktop/mobile regression coverage. Refreshed gallery images and the production package. |
| 1.0.2 | 2026-12-30 | Updated the solution name to `app-momentum-spa-solution` and rebuilt the production package with aligned component, solution and feature versions. |
| 1.0.1 | 2026-12-30 | Replaced the empty progress placeholder with a plain hyphen and rebuilt the production package. Standardized package developer details to Contoso and the community home URL. |
| 1.0.0 | 2026-12-30 | Imported as `app-momentum` with a ready-built package, public SPFx beta, gallery assets and three timed demo flows. Installed-tenant acceptance remains separate. |
| 1.0.0 | 2026-12-29 | Initial sample candidate with project setup, five views, task tracking and FlowPilot rehearsal. |

## Support and attribution

Contributed by [Vesa Juvonen](https://github.com/VesaJuvonen). This community sample is provided as-is for learning and evaluation. Use the hosting repository's issue tracker and contribution guidelines. Do not include private site data in reports.
All [sample issues and feedback](https://github.com/pnp/spfx-spa-samples/issues/new/choose)
are welcome. Generic SPFx/framework or SPA-model issues belong at
[aka.ms/spfx/issues](https://aka.ms/spfx/issues).

Zava campaign imagery and wordmarks are supplied sample assets; they do not imply endorsement. Review [media provenance and publication checks](docs/publishing.md#media-and-attribution) before redistribution. See the [SharePoint Framework overview](https://learn.microsoft.com/sharepoint/dev/spfx/sharepoint-framework-overview) for platform background.

<img src="https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/samples/app-momentum" />
