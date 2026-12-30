# Ten minutes: inspect, preview, verify and keep the data honest

**Audience:** business and technical reviewers. Extend the
[five-minute story](Closing-Bell-5-Minute-Business-Demo.md) with setup/recovery context and one
authorized source edit. Do not turn this into an unplanned site-provisioning or data-reset exercise.

## Before the session

- A tenant-free rehearsal is available with `npm run review` at `http://127.0.0.1:4317/`.
  Use the fictional UI for the review/scenario segments. Replace the real source-edit segment
  with the safe-edit recipe and regression-test walkthrough; do not claim a SharePoint save.
- For a tenant-backed presentation, confirm an approved demo web, account and current baseline. Use a second approved empty web only
  if a real first-use demonstration is part of the plan.
- Have the exact current package/build identity and [evidence boundary](todo.md#4-rehearsal-and-evidence)
  available. Identify debug, installed or fixture hosting honestly.
- Agree to edit only **StressShockPct**, record its current value and reserve time to restore it.
  If another person changes that row, stop rather than overwriting their work.
- Prepare [setup](assets/setup.png), [Overview](assets/preview.png) and
  [cap/cash](assets/cap-cash-trace.png) screenshots as labeled local-fixture fallback material.

## Run of show

### 0:00-1:00 | Explain the data foundation

Show the setup disclosure on the approved empty web, or use its screenshot without claiming a live
write. Explain the destination, 7 lists, 54 typed fields and 53 illustrative business rows.
Consent precedes writes. If actually provisioning, show real progress and read-back; allow its real
duration, or openly switch to the prepared Ready web. Do not fake a 60-second completion.

### 1:00-3:00 | Find the concentration

Read closing assets, portfolio return, benchmark and excess. Inspect the attribution table:
Semiconductors +190 bp and all other sectors net -50 bp. Close with Escape and show restored focus.
Trace the semiconductor capital ribbons and compare 28% weight with the 25% ceiling.

### 3:00-4:30 | Preview a cap

Select **Cap sector at 25%** and trace Cash. Show **$7.74m** cash, stress at about **$9.68m**
versus **$10.84m** held and a **$10.32m** budget. Liquidity moves from about **83.0% to 83.4%**
at the displayed one-decimal precision. NAV and historical returns do not change.

Say explicitly: "This does not save new holdings, place trades or rewrite the quarter."

### 4:30-6:00 | Inspect the path and the exact records

Use Decision lab's growth/drawdown and keyboard valuation inspection. Keep the scenario while
switching appearance and returning to Overview. Open Data & definitions and the actual source lists.
Explain sampled intervals, USD units, quarter-end cash flows and the distinction between data-read
and last-checked times.

### 6:00-8:00 | Make one real source edit

Return to **Current weights**. On the agreed disposable site, follow the
[safe edit recipe](docs/sharepoint-data.md#a-safe-live-edit-demonstration):
record StressShockPct, change the agreed baseline **15 -> 10**, save in SharePoint and force Refresh.
Show modeled held loss at about **$7.22m** while NAV/return stay **$258.0m / +6.20%**.

Do not change endpoint valuations alone: contributions must reconcile. If the source differs from
the rehearsed baseline, use actual figures or stop. A data-integrity warning is a correct outcome,
not a reason to normalize the data silently.

### 8:00-9:00 | Restore and explain recovery

Restore only the intentionally changed field after checking the row is still yours to restore.
Refresh and verify the original result. Explain the restore-first links for missing storage.
Do **not** delete a list to demonstrate the warning; restored GUIDs and relationships matter.

If a service request fails, show the explicit older-data/retry state or a prepared screenshot.
Do not retain a green live claim, invent zeros or secretly switch to fixture data.

### 9:00-10:00 | Close with the architecture and boundary

Summarize: a thin SPFx host, reusable React, typed editable storage, shared finance calculations,
focused D3, verified in-memory data and selective background checks. Warm details do not reload
the whole dashboard. Force Refresh remains available.

Return to Overview, Current weights, Growth and the agreed theme. Confirm no unplanned edit remains.
State the [outstanding installed/manual acceptance gates](todo.md#3-delivery-sequence-and-remaining-gates)
rather than presenting preview code as production-certified software.

## Operator checklist

- [ ] Correct host/build and real account; identify a fixture fallback if used.
- [ ] Baseline and prepared Ready web verified; no unauthorized provisioning.
- [ ] Cap is modeled; no business writes from review controls.
- [ ] One agreed source edit recorded, verified and safely restored.
- [ ] No destructive reset, tenant policy change or invented live evidence.
- [ ] Timed rehearsal, projector readability and fallback language reviewed.
