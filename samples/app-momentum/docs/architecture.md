# How Momentum works

[README](../README.md) · [Technical demo](../Momentum-5-Minute-Tech-Demo.md) · [Pilot guide](pilot-install.md)

One SharePoint web is the boundary for one project. The browser calls SharePoint as the signed-in person. Microsoft Graph assists with directory search and profile pictures, not task storage.

```mermaid
flowchart TD
  SPA[SPFx single-page host] --> App[Momentum React app]
  Preview[Local review host] --> App
  App --> Setup[Setup and recovery]
  App --> Board[Board, Roadmap and Brief]
  App --> Charts[Progress]
  App --> Posts[Optional Announcements]
  Setup & Board & Charts & Posts --> Repo[Typed repository and in-memory views]
  Repo -->|SPFx host| REST[Current web: SharePoint REST]
  Repo -->|Local review only| Fake[In-memory list simulator]
  App -->|Directory and photos| People[Host people adapter]
```

## Follow a card

Suppose **Review the mobile approval card** is in Review. A teammate opens the editor and changes **Status** to Done.

1. [Workboard](../src/components/Workboard.tsx) opens a separate detail read. The Board stays mounted. A drag and the status picker use the same saving path.
2. [Validation](../src/data/model.ts) checks the selected stage, active owner, date, optional milestone and blocker. The first stage accepts a title alone. The final stage cannot accept blocked work. Renaming a stage does not change its ID.
3. [saveWork](../src/data/board.ts) compares the displayed version with a fresh item and checks permissions. [SharePoint](../src/data/sharePoint.ts) sends the update with its server ETag and verifies the saved values by stable key. A stale writer cannot silently replace a newer task.
4. Momentum invalidates Work and rechecks the dependent list versions. [Progress](../src/data/progress.ts) counts the updated task in the last stage and removes it from the open owner and due-date totals. A saved card never updates a separate percentage or moves a milestone.

## Browser session and board feedback

[The shell](../src/components/Momentum.tsx) keeps the explicit Expand or Collapse choice above
the view navigation and stores it in session storage, scoped to the current web and signed-in
user. Returning from another view or reloading the same tab restores that choice. Without an
explicit choice, the Board keeps its responsive compact default at 680 px or less. If storage is
unavailable, navigation still preserves the in-memory choice and a warning explains that reload
cannot restore it. This preference never writes to the project lists.

[Workboard](../src/components/Workboard.tsx) reserves one fixed-height status strip above the
columns. Ready, saving, saved, refreshing, failed-update and empty-filter messages share that
space. Long messages can scroll within the strip rather than moving the columns. Status changes
are announced to assistive technology; errors also remain visible in an open work editor.

Saving and refreshing show a spinner and progress cursor and disable conflicting work actions.
The busy state covers the follow-up board read, not only the write request. If that read fails
after a successful save, the message distinguishes saved changes from a stale board and offers
**Retry refresh** without repeating the write. Last successful data stays visible.

## What lives where

| Site list | Why it exists |
|---|---|
| Momentum Setup | Installation version, state and conditional run lease. During initial setup it temporarily holds the confirmed input for retry. |
| Momentum Project | One project: name, dates, mission, context, brand and announcements setting. |
| Momentum Team | One row per project person, with a SharePoint Person field and active flag. |
| Momentum Stages | Editable labels in numeric order. The first and last positions have special meaning. |
| Momentum Milestones | Dated checkpoints with their own state. Multiple checkpoints may share a date. |
| Momentum Work | One row per task, with lookup fields to Team, Stages and optionally Milestones. |
| Momentum Announcements | Optional site-readable headline, body and publication timestamp. |

For example, if SharePoint user **42** maps to Team item **7**, `PersonId` on Team is 42 and `OwnerId` on Work is 7. Neither is the directory object ID. The roster does not grant site membership. For a field-by-field description see [the model](../design/sharepoint.md); the [typed schema](../src/data/schema.ts) controls provisioning.

**Initial counts:** six lists, 35 custom fields and 12 indexes; with announcements, seven lists, 38 fields and 14 indexes. Both have three indexed business lookups. The starting business rows are one project plus people, stages and milestones, plus **0, 10 or 15** explicitly requested FlowPilot items. The installation row is additional.

## Read and write boundaries

- [Setup](../src/data/setup.ts) checks the current web before writing. After explicit consent it creates the setup store, acquires a conditional lease, creates schemas, resolves relationships and verifies rows. Retry checks stable keys rather than deleting completed work. [List recovery](../src/components/ListRecovery.tsx) is a different, separately confirmed operation.
- [People](../src/components/People.tsx) waits for two characters and debounces search. Directory results can be replaced by an explicitly selected site-user search. Initials are a normal fallback. Only active roster records are offered for new assignments.
- [The shell](../src/components/Momentum.tsx) owns theme preview, navigation and the refresh schedule. A warm tab reuses verified data. The repository checks list identity, `LastItemUserModifiedDate` and item count and rechecks after downloading changes. It never treats metadata as an item ETag. **Refresh** bypasses the snapshots.
- [The dashboard](../src/components/ProgressDashboard.tsx) uses D3 scales and React-rendered graphics. Complete includes all work in the denominator. Each open-work breakdown includes every open task exactly once. A blank deadline is neither due soon nor overdue. “Next 7 days” means today through six days later in the [site time zone](../src/data/dates.ts).
- [Project views](../src/components/ProjectViews.tsx) separate saved settings from drafts. The feature flag controls visibility; the setup manifest records whether the optional storage was provisioned. Switching it off does not remove any list.

## Where to change things

| Change | Start here | Regression check |
|---|---|---|
| Workflow validation or save semantics | [Model](../src/data/model.ts), [board repository](../src/data/board.ts) | [Domain tests](../src/tests/Momentum.test.ts), [journey](../tests/journey.spec.ts) |
| New list field | [Schema](../src/data/schema.ts), [REST mapping](../src/data/sharePoint.ts) | Update inventory and read-back expectations; plan a migration for existing sites before release. |
| Demo scenario | [Generator](../src/data/samples.ts), [preview panel](../src/components/SampleContent.tsx) | [Sample tests](../tests/samples.spec.ts), all presenter counts and gallery captures |
| New theme | [Fluent tokens](../src/components/projectTheme.ts), [shell styles](../src/components/Momentum.module.scss), [chart palettes](../src/components/ProgressDashboard.module.scss) | [Theme and contrast checks](../tests/journey.spec.ts), [touch journey](../tests/mobile.spec.ts) |

The local [review service](../review/service.ts) simulates a subset of REST. It is not a permission boundary or proof of tenant compatibility. No review host, fixture mode or gallery script is an entry point in the [SPFx bundle configuration](../config/config.json).
