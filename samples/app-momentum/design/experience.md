# Momentum | Experience design

[18-page review deck](Momentum.pdf) · [Data and setup](sharepoint.md) · [Delivery checklist](../todo.md)

**The Board is the home page.** A person visiting for the first time should understand the purpose, the next date and what they own. A person visiting for the tenth time should be able to move a card without scrolling past a presentation.

These are static design studies, not running screens. The seven tasks, four people, eight updates and dates are one fictional snapshot on **19 November 2026**, not provisioning defaults. The picker and consent screens show an earlier point in setup. No real identities, site or API results are implied.

![Expanded work board](01-board.png)

## From the reference to the working day

| Review sheet | What to try in the future product |
|---|---|
| [Board](01-board.png) · [Dark Board](14-dark-board.png) | Read the project mission, select **My work**, open a card, move it. Collapse the campaign to keep the tabs, totals, next milestone and work controls. |
| [Roadmap](02-roadmap.png) | Choose a dated marker or its numbered row. Change the date and see the point move, the list reorder and the Board strip update. |
| [Brief](03-brief.png) | Edit the mission in one place. See the new copy on Board and Roadmap. Jump to the next date or return to work. |
| [Progress](04-progress.png) | Select a bar or View data. See which real tasks make up the number, how it was calculated and when SharePoint was read. |
| [Work editor](05-assign.png) · [Compact and touch](15-compact.png) | Compare the restricted owner list with the [directory picker](09-people.png). Open Move instead of dragging; see the destination and updated total announced. |
| [Announcements](06-news.png) · [Off, empty and mobile](17-news-states.png) | Choose **Announcements (8)** after Progress. Scan eight updates, read one alongside the list, then return to the Board without losing your place. Earlier design sheets call this tab News. |

### Shell and visual language

Keep the reference's Zava mark, bold editorial headline with an accent line, campaign photography, avatar row, three facts, warm date strip and low-shadow work cards. Replace the gallery controls with **Momentum / project**, **Board · Roadmap · Brief · Progress** and an optional fifth **Announcements** tab, Refresh, appearance, settings and a signed-in profile menu. Show the account name and current site there, not sample persona switching. Refresh reveals the last successful site read, not a streaming indicator.

The hero uses the actual mission. Wrap at a natural phrase where possible without rewriting it. Keep a single short sentence intact. The optional context is supporting copy. For long content show a bounded excerpt and **Read Brief**; always expose the full accessible text on Brief. The campaign stamp and poster lettering are theme artwork, not a fake project ID; replace the illustrative “Pilot 004” with the real project name or omit it.

Desktop target: 1,240 px content at 1,440 px, 78 px header, about one-third photo and two-thirds copy, 14–18 px board gaps. Segoe UI for reading; Arial Black or a heavy system fallback for headlines; Impact or a condensed fallback for poster copy. No redistributed system fonts. SharePoint host widths vary; use available space rather than negative offsets.

### [Four project looks](08-themes.png)

The setting belongs to **this app on this site**, not the tenant theme. Each option pairs one image, paper, action, and highlight. Selecting a tile previews it; only Apply saves the shared brand. Keep focus, measurements and work position stable.

| Look | Art direction | Source under `Q:\zava brand assets` | Light: paper / action / detail | Dark: ground / action |
|---|---|---|---|---|
| **Relay** (reference) | Running forward; warm poster, red rail | `ZavaMesh\Photos\ZavaMesh Photo 1.png` | `#F5F2EA / #A53D25 / #D8FA82` | `#191817 / #FF9878` |
| **Forge** | Precision assembly; midnight blue, fine stitch | `Zava\Photos\Zava Photo 4.jpg` | `#ECF3FC / #185795 / #95E7FF` | `#101C2A / #8CCDFF` |
| **Form** | A new shape being printed; jade and citrus | `ZavaMesh\Photos\ZavaMesh Photo 6.png` | `#EFF5EB / #106354 / #C1F549` | `#102620 / #88E1BB` |
| **Pulse** | Light through fibers; plum and electric pink | `ZavaPulse\Photos\ZavaMesh Photo 2.jpg` | `#F8F0FA / #80266E / #FFB9EE` | `#221627 / #FBA9E6` |

Use the supplied `Zava\Logos\png\Zava logotype-clr.png` and `Zava logotype-wht.png`. The four illustrated portraits are from `Zava\Team\<name>\<name>.png` (Carole Poland, David Power, Krystal McKinney, Mauricio August). They belong only in the review visuals. Bundle optimized approved artwork and still/motion assets later; no drive dependency in production. Test crop, readable overlays, focus and contrast in every pairing. Highlight colors decorate, not small text on white.

Personal **System / Light / Dark** is independent of the shared look. Default to the owning window's `prefers-color-scheme` and follow changes only in System. Persist only the override in `sessionStorage`, namespaced by app, web ID and signed-in user ID. Clear the override on System; use memory if storage is unavailable. No OneDrive permissions for a session preference.

## First visit: ask before creating

Check without writes. A ready site opens directly to work. If uninitialized, name the current web, describe persistent lists, and offer **Set up project** only to a verified site owner with the required rights. Others see “A site owner needs to set up Momentum here” with the site link and Retry. The same owner check applies to resume and adding the News list later. Never infer a new project from access denied.

| Step | Interaction and validation |
|---|---|
| 1. [Project and brief](07-project.png) | Suggest the site title; ask name, start and end with calendar and typed input, mission, optional success context. Show the full year. End cannot precede start. |
| 2. [Look and feel](08-themes.png) | Four keyboard-selectable image tiles with a named, visibly checked selection; preview appearance independently. |
| 3. [Project team](09-people.png) | Suggest the signed-in user, removable. Require at least one unique person. Explain the distinction between assignment and site access. |
| 4. [Work stages](10-stages.png) | Ask for count first, minimum two. Offer Backlog / In progress / Review / Done as an editable preset. Generate exactly the selected number of fields. For two use To do / Done. Reorder with up/down or drag. Require unique nonblank labels. Confirm before discarding entered names on a reduction. |
| 5. [Milestones](11-dates.png) | Start with two empty rows, add as needed. Ask for title, target day, short detail and state. Allow same-day checkpoints; sort by day. Keep dates within the project. Distinguish this dated plan from work stages. |
| 6. [Announcements and review](12-consent.png) | **Enable announcements** and **Generate sample content** default off. The latter adds ten FlowPilot tasks and offers five optional updates if announcements are enabled. Show actual destination, names, totals, rights and resume behavior. Only **Start provisioning** writes. |
| [Provisioning](13-setup.png) | Verified counts, current action, upcoming steps. Bundled motion with a static reduced-motion equivalent. On failure: “Setup paused at Work / Owner. Your completed steps are saved.” Show the actual cause, correlation ID if available, and safe Retry. Never promise a save before confirmation. |

Back retains drafts in React memory. Cancel and exit warn about losing unsaved input. Before consent, refresh discards the draft. After consent a refresh inspects actual progress. Route errors to the relevant field, with a focused summary; don't erase other steps. The first Board starts empty unless explicitly populated with FlowPilot samples. Project settings also offers a separate preview and confirmation for owners after setup.

## People: two intentionally different controls

**Decision:** both pickers use the Fluent UI v9 `Combobox`, `Option` and `Avatar` components. Share presentation and keyboard behavior, not data sources. Momentum owns the [people data access](sharepoint.md#people-data-access); neither control receives the full SPFx context.

**Project roster (setup and settings).** Use multiselect with a visible list of selected people and individually labeled Remove actions. Keep selections across searches, paging and wizard Back. Search after two characters with a 300 ms debounce. Query delegated Graph v1.0 `/users` by escaped display-name, mail or UPN prefix, requesting only `id,displayName,mail,userPrincipalName` and a small result page. Ignore superseded results. Present photo, display name and secondary address; support arrow keys, Enter, Escape and announced results. Never select a person automatically because a display name matches. No free-text identities or group expansion.

- Deduplicate by directory object ID, not email. After confirmation, resolve the chosen account to this web's SharePoint principal (including `ensureUser` only if necessary). Verify the mapping, then store that ID in Team.Person. This can register the principal; it never invites anyone or grants access. A missing or ambiguous mapping stops that entry for correction.
- Request only delegated `User.ReadBasic.All` for combined [user search](https://learn.microsoft.com/graph/api/user-list?view=graph-rest-1.0) and [profile images](https://learn.microsoft.com/graph/api/profilephoto-get?view=graph-rest-1.0), subject to tenant approval. Use the supported SPFx Graph client, `/me/photo/$value` and `/users/{id}/photos/48x48/$value` for visible faces; bound parallelism, release blob URLs on cleanup. No image, denial or delay: initials and accessible name, not a blocked board.
- Guest callers cannot list directory users. If directory search is unavailable, explicitly offer **Search people already known to this site** using permitted current-web user reads, excluding groups and non-user principals. Explain the narrower results. Verify the same principal before saving; never infer membership from the site's user information list. If neither source works, offer Retry or owner assistance. No broad Graph writes or directory enumeration.

**Task owner.** Use single-select with local filtering over freshly read active Team rows, **not** tenant search. Backlog starts unassigned. Elsewhere suggest the current person only if on the roster. An owner can be selected even when Graph is unavailable. Verify again on Save; if the owner became inactive, preserve the draft and request another selection. Keep an inactive past owner visible on completed work. Require reassignment of open work before deactivation and on reopening an inactive owner's task. With no active teammates, allow Backlog capture and explain how to restore the roster before advancing.

### Picker validation

**29 Dec 2026 · local feasibility, not tenant acceptance.** Three disposable copies of the generated SPA, SPFx `1.25.0-beta.0`, React/DOM `18.3.1`, Node `26.13.0`, npm `11.20.0`. Package installation disabled lifecycle scripts. The normal production Heft build ran the scaffold test and packaged each successful import. Sizes below are complete minimal probe packages, not incremental costs or a production comparison.

| Candidate | Installation and build | Decision |
|---|---|---|
| [PnP `4.0.0-beta.4564949`](https://www.npmjs.com/package/@pnp/spfx-controls-react/v/4.0.0-beta.4564949) (`beta4`) | React range matches. Default npm install failed with `ERESOLVE`: SPFx peer `>=1.24.1 <2.0.0` excludes this prerelease. Aligning all SPFx peers failed because `@microsoft/sp-dialog@1.25.0-beta.0` was unavailable. Diagnostic `--legacy-peer-deps` build with `ControlStrings` registration succeeded (336,359 bytes), leaving eight SPFx peers absent. | Do not ship with peer checks disabled. Recheck PnP first on a supported release. Its [picker](https://github.com/pnp/sp-dev-fx-controls-react/tree/v4-dev/libraries/spfx-controls-react/src/controls/peoplepicker) uses Fluent v8, not v9. |
| [João’s `@spteck/spfx-react-controls@1.3.1`](https://github.com/joaojmendes/spfx-react-controls/blob/main/packages/spfx-react-controls/src/components/PeoplePicker/README.md) | Default `ERESOLVE` on SPFx peer `^1.24.2`. With four scoped overrides, the focused import initially failed `TS2307`; mapping its declaration resolved that. Heft passed (100,399 bytes), as did `npm ci --dry-run`. | Not selected. Avoid the peer and type-resolution exceptions. |
| Fluent UI v9 `@fluentui/react-components@9.74.9` | Standard install and Heft build passed without overrides (60,323 bytes). | **Selected for both pickers.** Momentum supplies the directory and SharePoint connections. |
| [hTWOo `@n8d/htwoo-react@2.11.3`](https://www.npmjs.com/package/@n8d/htwoo-react/v/2.11.3) | Published archive inspection only. React 18 is in range. Persona, Select and Tag components, no dedicated connected people picker found. | Would still need custom integration; no second design system just for this. |

**Browser evidence.** Chrome 159 ran the real picker modules separately from the Heft builds with fictional people, simulated service boundaries, intercepted network, and mocked SPFx logging, localization, styles and telemetry where needed. All three selected two people by keyboard, retained selection through a theme change, passed a separate roster-only owner check and unmounted without uncaught errors in the final run. João distinguished “No matches” from a rejected search and showed Retry. PnP's shipped `lib/services/PeopleSearchService.js` returns an empty array for non-OK results, so a simulated 403 looked like no matches. With user-only search, no group and `ensureUser=false`, only the search POST was observed. PnP returned claims keys, not SharePoint numeric IDs. Its **string group ID** branch calls `ensureUsers` during search regardless of that flag: exclude it before consent. The Fluent probe used local filtering and explicit error handling, not a complete directory implementation.

**Implementation acceptance:** repeat a clean `npm ci` and build for Fluent v9, then test the actual installed SPA on an authorized web. Verify no pre-consent mutations or short-query directory calls, real Graph scope and denial, photos/initials, guests, duplicate names, pagination, stale responses, keyboard removal, theme/portal behavior and assignment read-back against Team. No real account, Graph call, site write or deployment was tested here.

## Everyday interactions

- **Board:** filter by title, label or owner name and optionally My work. Show visible vs total counts, clear filters, keep empty columns and distinguish “No matches” from “No work yet.” Order by due day (undated last) then key; dragging changes status, not rank. Global Add starts in the first stage, column Add in that stage.
- **Card markers:** show the label on the left, and the High arrow and Blocked flag on the right, independently. When available, the flag's tooltip shows the blocker reason. Append Overdue beside the date for open work due before the current site day. All three can appear together, with readable text in light and dark modes.
- **[Quick capture](18-quick-capture.png):** in the first stage, enter a title and press Enter or Add. No automatic assignment or date. Offer optional details; either owner or due date can be supplied independently. Show “Unassigned” and “No due date” where applicable. Keep quick capture available for the next idea.
- **Leaving Backlog:** if the destination is any later stage, including Done, require an active owner and date. For drag, Move or editor changes, prompt for just the missing fields before moving. **Save and move** updates the card once; Cancel leaves it unchanged. Adding directly to a later column has the same requirements. Returning to Backlog keeps existing values unless explicitly cleared.
- **Move:** highlight destination, show pending state, disable duplicate drops. Same stage does nothing. Card arrow, keyboard and touch use a named Move menu. Commit one conditional update. Announce success after read-back; preserve focus and offer a link if the filter excludes the result. On failure return to the verified position. On conflict show the latest owner and stage alongside the unsaved choice, then let the user reapply explicitly. Confirm destructive actions by title.
- **Roadmap:** compact Board strip is an ordered summary, not an elapsed-time axis. Roadmap plots `(day - start) / (end - start)` in calendar days. Stack collisions, group close markers into a labeled list and handle a one-day window as one position. Show today only inside the window. Dates, status and edit actions remain available as text. The numbered rows are authoritative, including overdue markers. No timeline inferred from tasks.
- **Brief:** edit mission and optional context. The three lower links use project dates, next unresolved milestone and active team. If none remains, show “All milestones complete.” No separate brief list.
- **Progress:** React draws SVG from focused D3 scales, stack and arc geometry. Count all work for the completion ring and ordered stage bars. Include “No due date” and “Unassigned” buckets when present, so each open-work breakdown reconciles. Use labels, numeric equivalents and data-driven one-line summaries. A zero denominator shows “No tasks yet,” not 0% or NaN. View data opens a fresh, scoped table with exact rows, calculation, source and timestamp. No fabricated history, velocity or forecast. See [metric dependencies](../todo.md#evidence-dependencies).
- **Announcements:** the tab and its published total are the only entry on Board. No feed competes with work. See [reader behavior](#announcements-reader).
- **Settings:** preview brand; edit shared project details, people, dates, stage labels/order and Announcements with the safeguards in the [model](sharepoint.md). Show read-only values and an explanation when unavailable. Separate personal appearance from changes affecting everyone.

## Announcements reader

![News tab with eight updates and the selected article](06-news.png)

- **Find:** the top bar shows **Announcements (8)** from every main view when enabled. This is the total, not an unread signal. With no posts, show **Announcements** without a badge and “No announcements yet.” Only contributors see **New announcement**.
- **Scan:** show up to ten compact rows at a time, newest first. Include headline, author, date and a one-line preview. **Load more** appends older posts without losing the selection. The total spans all pages.
- **Read:** on wide screens open the newest article alongside the list by default, or the linked article if specified. Mark the selected row with a border and accessible current state. On phones start with the list, then show the article full-screen. **Back to Announcements** restores the row, scroll and focus. Returning to Board preserves filters and stage while refreshing its data.
- **Write:** permitted contributors choose **New announcement** or **Edit announcement**. The dialog includes a taller, vertically resizable message field and names the audience before Publish. Keep the author and original publication date on edits; show Edited and modification time. After confirmation, select the saved post and refresh the list and badge. Keep unsaved text on conflict.
- **Turn off:** remove the tab, count and destination entirely. For an old link or an active reader, explain that Announcements is off and offer Board; do not fetch the post. Re-enabling brings back existing posts. See [off, empty and mobile](17-news-states.png).

## Small screens, accessibility and failure

At intermediate widths compact the header and keep readable columns in a labeled horizontal region. At 680 px of app width or less, default to a compact Board with one stage, a stage picker showing counts, previous/next arrows, the next milestone and visible Add. Selecting Status in the editor moves work without a drag gesture. Use full-width editors, stacked charts and a vertical date list. Keep all enabled tabs reachable; wrap the navigation at narrow widths or high zoom rather than cropping controls. Target 44 px touch controls, WCAG AA contrast, visible focus, skip link, keyboard-only flows, text alongside color, and polite status messages. Respect reduced motion throughout.

Keep navigation in the mounted app. Scope Fluent portals, focus return, media listeners and chart IDs to its document. Escape dismisses the innermost popup before the editor; dirty edits require confirmation. A failed detail read leaves the Board visible; a failed page refresh replaces misleading current claims with an explicit retry. Missing permissions, offline, throttled, removed record and invalid relationship each name a next step. Never swap in the pictured sample.
