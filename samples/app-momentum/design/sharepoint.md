# Momentum | SharePoint model and first use

[Review checklist and counts](../todo.md) | [Screens and user picking](experience.md) | [Model diagram](16-model.png)

**One project per web.** Resolve the current web ID, URL, signed-in principal, regional settings and authenticated transports from the supported SPFx host. Never infer the web from the tenant root or a pasted URL. Use SharePoint REST for project data; Graph assists with identity discovery and pictures only. No remote database, Planner sync, private list, background job or OneDrive store.

![One task and three relationships](16-model.png)

## 1. Stored facts

Proposed schema v1, setup-input format v1. App-owned generic lists in the current web, prefix `Momentum `, names below. Pin the component ID, web ID, resource name and schema identity in the ownership marker on creation. Verify marker, template and actual list GUID before reuse. Resolve references by GUID within this web. A matching display name alone is never proof of ownership.

Every list uses required built-in **Title**, standard ID, Created/Modified, Author/Editor and server ETags. Every list adds **Key** (Text 100, required, unique, indexed, immutable). Only Key has native uniqueness. Title is for people, never identity. Use fixed singleton keys, stable per-person keys and generated GUIDs for other rows. Never renumber keys on rename, drag, reorder or resume. Numeric SharePoint IDs are local relationship targets only.

Below, `?` means nullable, `*` indexed in addition to Key. Text lengths are maxima. Note = plain multiline text, never HTML. Integer = Number with zero decimals. Dates are SharePoint DateTime with date-only display; instants are UTC DateTime with time. Booleans have explicit values. Choice values are closed, single-select. No hidden chart series or counters.

| List and cardinality | Fields beyond Title and Key | Rules |
|---|---|---|
| **Setup**: one `installation` | SchemaVersion, SeedVersion: positive integers; State: Preparing / Failed / Ready; RunId: Text 36?; LeaseUntil: instant?; Step: Text 255?; SetupInput: Note?; IncludeNews: Boolean | Operational only. Title = Momentum installation. Initial IncludeNews records whether a News list is expected. No lease or pending input on Ready. |
| **Project**: one `project` | StartDay, EndDay: date; Mission: Note (300); Context: Note (2,000)?; Brand: Relay / Forge / Form / Pulse; NewsEnabled: Boolean | Title = project name (100). Start <= end. Mission is the hero and brief; context describes success. NewsEnabled controls the fifth tab, count and reader, not data deletion. |
| **Team**: one per person | Person*: single Person, users only; Active: Boolean, default true | Title = display label, authoritative identity = Person. Key `aad:<object-id>` when available, otherwise stable web-scoped principal login identifier mapped to a bounded deterministic key. Match existing Person ID before adding or reactivating; reject aliases that duplicate a person. |
| **Stages**: at least two | Position: positive integer | Title = status label (40), unique after trimming and case folding. Unique position checked by app. First = default, last = completed. Prefer gaps of 100 for insertion. Do not infer semantics from English names. |
| **Milestones**: at least two at setup | TargetDay*: date; Detail: Note (1,000)?; State: Upcoming / In review / Done | Title (120). Target within project. Order by day, then Key. Late is derived, not a fourth stored state. |
| **Work**: empty by default | Details: Note (2,000)?; Priority: Low / Normal / High; Owner*: Lookup Team?; Stage*: Lookup Stages; DueDay*: date?; Label: Text 40?; Milestone*: Lookup Milestones?; Blocked: Boolean; BlockReason: Text 255? | Title 3-120. Normal and not blocked by default. Stage required. Owner and DueDay may be null only in the first stage. Warn about dates outside the project. Block reason only while flagged. Prevent completing a blocked task until resolved. |
| **Announcements**: only if selected, empty by default | Body: Note (4,000); PublishedAt*: instant | Title = headline (120). Required list name `Momentum Announcements`. Preserve original publication time on edits. |

Work.Owner, Stage and Milestone are **single indexed Restrict-delete** links displaying parent Title. A person can own many tasks, each stage can hold many tasks, each milestone can have zero or many tasks. Team.Person is a SharePoint user field, not a fourth business lookup. Resolve people from Team separately instead of depending on chained lookup expansion. A domain reference `Stage` becomes `StageId` only on the REST boundary, never `StageIdId`. Clearing a milestone writes null.

Editable default views show Title and user-facing fields, with Work ordered around Stage, Owner, DueDay, Priority, Blocked, Label, Milestone and Details. Keep operational values and immutable keys out of normal edit flows. Setup view shows state, version and step. Hiding fields is not access control. No separate list per phase, user, tab, chart or brand.

### What changes with the wizard

| Selection | Lists / custom fields / indexes / native unique / domain lookups | Business rows | Setup |
|---|---|---|---|
| 1 person, 2 stages, 2 milestones, no news | 6 / 35 / 12 / 6 / 3 | 6 | 1 |
| 4 people, 4 stages, 4 milestones, news | 7 / 38 / 14 / 7 / 3 | 13 | 1 |
| P people, S stages, M milestones | As above by announcement setting | `1 + P + S + M` plus 0, 10 or 15 samples | 1 |

One view per list. Index totals include unique keys and all three Restrict links, not built-ins. No author-private list or app-coordinated substitute for uniqueness. Team, Stages and Milestones grow by rows, not columns. [Review sheet 12](12-consent.png) shows the default, empty-content case.

The optional FlowPilot launch contributes ten tasks and, when selected with Announcements enabled, five announcements. Only explicit confirmation starts writes. The wizard persists a batch ID and announcement choice in its resumable input. Settings keeps the reviewed batch in memory for retry. Both use the same `flowpilot:<batch>:<kind>:<index>` keys; retries verify existing rows and add only missing keys. No sample template is a runtime read fallback.

## 2. Access and user resolution

Inherit site permissions on all lists. Visitors read. Contributors with effective item permissions can add/edit work, brief, milestones and enabled news; removal requires Delete Items. Check actual list/item permissions on action, not group names or roster status. In-app shared configuration (branding, roster, stages, project window, feature toggles) requires Manage Lists.

**Only a verified site owner may start or resume provisioning or create a list through Momentum**, including adding News later. Verify ownership for the current web using authoritative SharePoint ownership information and independently check Manage Lists and the necessary read/add/edit rights before consent and again before writes. Manage Lists alone is insufficient; Members with Edit can hold it. If ownership cannot be verified, stop without provisioning and show owner guidance. Validate owner detection for the target site's group model during the first live test.

**Important trade-off:** these configuration controls are UX gates, not an owner-only security boundary. With inheritance, contributors may be able to change configuration or setup rows directly in SharePoint. Validate them like any other input; never use a stored value to escalate rights, choose another web or run arbitrary operations. Enforced owner-only metadata would need separately approved list permissions and live checks. Do not copy Employee Hub's broken-inheritance policy by accident.

### People data access

The [two Fluent UI v9 pickers](experience.md#people-two-intentionally-different-controls) use separate typed operations behind the existing SPFx transport boundary. Keep directory object IDs, SharePoint user IDs and Team item IDs distinct in the types. Neither picking nor resolving users grants site access.

| Operation | Source and behavior |
|---|---|
| Search people for the roster | Delegated Graph client, `User.ReadBasic.All`, filtered `/v1.0/users` reads only. No request on open or short input. Follow Graph-provided next links only for the current search; cancel or discard stale results. Distinguish no matches, access denied, throttling and network failure. Offer explicit current-web `siteusers` search when permitted; do not silently narrow results or request broader permissions. |
| Display photos | Load visible faces independently through Graph. Use initials when unavailable. Never require a photo to resolve or assign someone. |
| Save project team | Only after **Start provisioning** or an explicit roster settings save, resolve the selected account against the current web through `SPHttpClient`. Reuse an existing principal or call `ensureUser` if needed. Reject ambiguous accounts; never match by name alone. Check for an existing Team row by stable key and Person ID before inserting. Write the verified SharePoint user ID as `PersonId` and read it back. |
| Assign work | Read active Team rows from SharePoint, filter locally and recheck the selected row immediately before saving. Write its **Team item ID** as `OwnerId` on Work. Use the actual item ETag for edits. Verify the lookup after saving; if membership changed concurrently, report the conflict rather than claiming success. No directory query for owner options. |

For example, if a selected person resolves to SharePoint user `42` and their Team row is item `7`, save `Team.PersonId = 42` and `Work.OwnerId = 7`. My work compares the signed-in site-user ID with `Team.PersonId`, then matches tasks by the Team row ID. Only confirmed identities persist; never store search-result pages, photos or credentials in project lists. No additional list, column or OneDrive grant is required.

## 3. First-run protocol

| Inspection result | UI and permitted transition |
|---|---|
| No owned objects | Setup wizard for a verified site owner with sufficient rights; otherwise ask an owner. No writes. |
| Compatible, Ready, no lease | Verify required schema, views and sharing policy, then fetch current rows. No setup changes or reseeding. |
| Preparing, lease valid | Show real stage and Check again. No second provisioner. |
| Owned incomplete bootstrap, expired run or Failed | Inspect actual state, show what exists and what remains. A verified site owner explicitly resumes; never infer rollback. |
| Access failure, timeout, network error | Distinct Retry or access guidance. Not proof of an absent list. |
| Missing required list | Offer permission guidance, Site contents, Recycle Bin and Check again. Keep the Board available if only announcements are missing. A verified owner can explicitly re-provision an empty Work or Announcements list after dependency checks. Restore configuration and lookup parents instead of recreating them. |
| Foreign collision, unrecognized version, duplicate singleton, incompatible schema or invalid references | Stop. Show action, source and owner review path. No takeover, downgrade or automatic repairs. |

1. **Inspect without mutation.** Check permissions, known lists, filtered field collections, ownership, versions, lease and readiness. Bound read-only verification to four lists concurrently, abort at 30 s. Include field types, required flags, choices, defaults, precision, indexes, uniqueness, lookup targets/deletion behavior, visible fields and inheritance. Permission probes, previews, opening review and user search must not call `ensureUser` or create anything.
2. **Review and consent.** Derive a normalized plan and counts from the typed schema and validated inputs. Show exact current web, list names, operations, site visibility, principal registration and persistence. Recheck permissions and inspect again on **Start provisioning**. No initial records beyond the answers and setup row.
3. **Bootstrap and coordinate.** Ensure only the owned Setup shell and fields first. Reconcile simultaneous creates by inspecting the actual object. Create the unique `installation` row once with approved input, stable IDs and versions; read the winner. Never replace another initializer's input. Acquire a lease with that row's actual ETag **before** the failure handler or domain work. A competing writer reloads and waits.
4. **Resume contract.** SetupInput is a temporary, versioned copy of the confirmed inputs and stable keys for missing rows, not runtime data. Store only the necessary account references, not directory results, images or secrets. Disclose site visibility and possible version retention. Validate size before consent; never truncate. If it exceeds the verified Note limit, split into numbered, uniquely keyed operational parts only after a revised count/consent design is approved. For v1 block oversize plans with a clear message. If interrupted before input is saved, reopen the wizard; no domain work should exist then. Clear the active copy on Ready.
5. **Own the run.** Propose a 180 s lease renewed every 20 s even during slow requests, using server time from response headers and a conservative skew allowance. If the clock is uncertain, don't take over. Serialize renewals and status changes. Check run ID, expiry and ETag before mutations, stop on loss, wait for pending heartbeats before finalization. Expiry does not cancel outstanding requests; reconcile before resuming.
6. **Ensure schema.** Create all selected shells, then typed fields, indexes, uniqueness, relationships and views. Serialize schema mutations. For `CreateFieldAsXml` use supported options 24 where internal name and default-view inclusion are intended. Verify actual metadata immediately. Query missing fields as a collection: a missing field-by-name can return 400. Reconcile the known `0x8007047E` schema race before a bounded retry. Do not interpret arbitrary 400/500 responses as absence or success.
7. **Insert missing records.** Resolve people, then create Project, Team, Stages and Milestones by stable key. Use bounded item batches, checking each response part. Preserve existing row values and versions on retry. A denied create stays denied. A timeout after a POST requires reconciliation before another attempt. Conflicting unexpected rows require review, not deletion.
8. **Verify and enter.** Re-read schema, keys, expected initial counts, dates, unique people, positions, lookup targets, and live rows. Verify empty lists or the exact opted-in sample counts and keys. Calculate facts from this read, never the wizard draft. Stop heartbeats, recheck ownership, conditionally persist Ready and clear the lease and temporary input. Confirm by read-back. Enter the Board with verified data. Later Ready reads validate current integrity, not initial counts.
9. **Recover.** On error report the actual stage, sanitized service status/correlation ID and whether a write may have committed. Only the unexpired owner may mark Failed and release using a fresh conditional write. Preserve the primary cause if cleanup also fails. Never remove lists, recreate data, reset user edits or claim success from a progress animation. Do not log request digests or personal inputs.

Count each verified shell, field with constraints, view, setup row, business item, final relationship/read check and Ready read-back once. The four-person example with News has `7 + 38 + 7 + 1 + 13 + 1 + 1 = 68` units. Unknown work is indeterminate. Retries and heartbeats add no units. A resumed object counts only after verification.

## 4. After setup

- **Quick capture:** a title alone creates work in the lowest-position stage, independent of its label. Supply Key, Stage, Normal priority and Blocked=false. OwnerId and DueDay are independently nullable; never synthesize an owner or date. Keep both columns indexed and the Owner relationship restricted when populated. Include undated work in reads, not just date-range queries.
- **Move work:** fetch the item and current references, compare to the displayed version and validate the destination. Outside the first stage require an owner and due date on create, edit or move. Check active roster membership on assignment or advancement. If needed collect missing values first, then update StageId and any supplied fields together using the expected ETag. Cancel writes nothing. Preserve values on return to the first stage. Direct list edits can bypass conditional requirements: flag missing values outside Backlog for correction, without guessing or dropping rows. Re-read, then recompute Board and Progress. In the pictured example, moving the unblocked 20 Nov task from Review to Done changes completion from 1/7 to 2/7, Review from 2 to 1 and due-soon from 4 to 3. No milestone changes.
- **Change stages:** preserve keys and IDs. Keep the first (quick capture) and final (complete) stages in place after launch; both can be renamed. Add or reorder intermediate stages with a single new gap position where possible. If no gap remains, require reviewed re-spacing. Only remove empty intermediate stages. Reassign linked tasks first and respect Restrict. Detect concurrent position collisions before allowing further moves.
- **Change dates or team:** validate the current dependencies before narrowing dates or removing someone. Keep historical people inactive rather than deleting them. Reassign open work first. Require valid dates for affected milestones; never shift them automatically. Prevent deletion of referenced checkpoints and retain at least two.
- **Enable News later:** preview the additional shell, three fields, two indexes, one unique key, one view and zero posts. Obtain owner consent, coordinate via the Setup row and ensure just that owned list. Persist expected schema only after verification, then conditionally enable Project.NewsEnabled. Reconcile interrupted changes explicitly without reseeding. Turning off removes the tab, keeps IncludeNews true for schema checks and preserves posts. Re-enable after verification. A never-enabled site has no News list.
- **News navigation:** gate the tab, routes, badge and post actions on Project.NewsEnabled, not list presence. When off, cancel pending item requests and reject stale links without fetching posts or totals. When on, read the total independently of Board data. Count visible published items via a minimal, paged ID projection; no bodies on Board, stored counters, read receipts or extra fields. A slow or failed count must not delay work: omit the badge while pending or on failure, expose retry and never substitute zero.
- **News reader:** page ten at a time in descending PublishedAt order with Key as a stable tie-breaker. Fetch only the selected post for an independent detail refresh. All rows are published; a missing date is a data error. After Publish or Edit, verify by read-back and refresh list, selection and total. An edit uses the original ETag, preserves PublishedAt and does not bump the post or increment the count.
- **Existing data:** explicit task deletion is an edit, not a missing seed. Keep default views usable for direct SharePoint edits. Reject missing or duplicate identities, broken references and invalid dates with links to affected rows. No silent zero fill. No irreversible project reset.

## 5. REST and freshness contract

Use a narrow SPHttpClient adapter for current-web operations. Annotation-free `application/json;odata=nometadata` write bodies, including shell creation. Request `application/json;odata=minimalmetadata` for ETag-bearing results. Preserve opaque ETags exactly, including quotes and weak prefixes. Never `IF-MATCH: *`. Missing ETag blocks conditional saves. A 412 reloads the changed record alongside the draft; 403 explains rights; 404 offers return; 429/503 honor Retry-After with bounded backoff. No batch envelope stands in for individual results.

Use site regional settings, with an explicit supported time-zone mapping. Keep calendar dates as local days; prove site-noon to UTC serialization and same-zone read-back across DST. No browser-midnight conversions. Instants display in site time. Validate in the target web before finalizing the mapping.

**Freshness contract (SPA-5):** follow the [mandatory client-side caching and background refresh rules](../agentic-creation-rules-spa.md#spa-5-mandatory-client-side-caching-and-background-refresh). Keep verified list snapshots only in the mounted app for the current web and account. No business data in browser persistence. HTTP requests still use `no-store` and follow same-web paging. Do not cache drafts, credentials or write results as authoritative reads.

Serve the last successful view immediately. While visible and outside editors/settings, check every 60 seconds; also check on tab changes, window focus, visibility return and reconnection, with a 15-second cooldown. Compare list ID, `LastItemUserModifiedDate` and item count in a grouped metadata request. Reload changed lists only and verify versions again before committing the new set. Ignore `LastItemModifiedDate` maintenance noise. Retry boundedly on concurrent changes. Recompute site-day metrics on revalidation even when no rows changed.

The top-bar **Refresh** clears list and permission snapshots, repeats readiness verification and fetches current data. Show the last confirmed view with a warning on transient refresh failure; clear it on confirmed access loss. Writes invalidate the affected list, retain permission and ETag checks, and read back from SharePoint. News bodies are lazy and keyed by list version. Photo requests are shared for five minutes, with a one-minute delay after failure. Active details retain independent busy/error state; a late response must not replace a newer view.
