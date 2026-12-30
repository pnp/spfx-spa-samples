# Five minutes: understand the lead before celebrating it

**Audience:** investment-committee and business leaders. **Story:** a strong quarter depends on one
concentrated sleeve; inspect the evidence and compare a cap before deciding what to discuss.

## Presenter setup

- For a tenant-free rehearsal, run `npm run review` from this sample and open
  `http://127.0.0.1:4317/`. Follow the same UI story with fictional records; source-list links
  and simulated requests are not real SharePoint evidence.
- For a tenant-backed presentation, use an approved, already provisioned demo web. Prefer the installed package for a release demo;
  identify a localhost SPFx debug session if that is what is running.
- Check the [baseline](docs/sharepoint-data.md#financial-assumptions): **$258.0m**, **+6.20%**,
  **+140 bp**, **$10.84m**. If records differ, use their actual figures or stop.
- Start in **Overview**, dark mode, **Current weights**, Growth, with no open dialog. Reset clears
  selections/scenarios only; it does not restore SharePoint values.
- Rehearse at 1440x900 or the actual projector size. Keep the
  [Overview screenshot](assets/preview.png) ready as an explicitly labeled fixture fallback.
- Do not perform first-time provisioning during the five-minute slot. Explain consent briefly,
  or demonstrate it separately on an approved empty web. Never use staged progress.

## Timed script

| Time | Show / do | Suggested narration |
|---|---|---|
| 0:00-0:45 | Overview's four KPIs. Pause on excess return. | "A good quarter starts the conversation. We closed at 258 million, returned 6.2 percent and beat the benchmark by 140 basis points. The next question is how much of that result depends on one position in the portfolio." |
| 0:45-1:35 | **Who earned the lead?**, then its top-right inspector. Read +190 bp from Semiconductors versus +140 bp total. Close with Escape. | "One sleeve contributed more than the entire lead. The other sleeves netted negative 50 basis points. The exact figures are one click away, without taking me out of the review or reloading the dashboard." |
| 1:35-2:30 | Trace **Semiconductors** in Where capital flows. Show the 28% allocation and 25% ceiling. | "Now I can see where that exposure sits. The ribbons encode dollars, not decoration. Regions, sleeves and totals all reconcile to the same closing assets." |
| 2:30-3:35 | Select **Cap sector at 25%**, trace **Cash, $7.74m**, then show stress. | "This is a preview, not a trade. Reducing the sleeve by three percentage points raises 7.74 million in modeled cash. Stress falls from about 10.84 to 9.68 million, below the 10.32 million risk budget. Historical returns and net assets stay fixed." |
| 3:35-4:25 | Decision lab, Drawdown and a valuation observation. Switch to light mode, keeping the cap. | "The deeper view keeps the decision context. We can inspect the path, not just the finish, and compare the selected sleeve with its mandate. The appearance changes; the facts and scenario do not." |
| 4:25-5:00 | Return to Overview. Open Data, point to source-list links and read time, then close. | "This is a SharePoint application backed by editable typed lists. Warm navigation reuses verified data while changes are checked in the background. We can inspect the exact records and force a fresh read. The purpose is a better evidence-led conversation, not an automatic investment decision." |

## Close and reset

Restore **Overview**, **Current weights**, Growth and the agreed theme for the next presenter.
Do not delete/reseed lists or pretend Reset undoes an external edit.

The timing includes interaction pauses; rehearse twice rather than adding every panel to the story.
For a real source-list change, use the [ten-minute journey](Closing-Bell-10-Minute-Demo.md).
If the live host is unavailable, show the published screenshots or labeled local fixture review
and say that this fallback does not test SharePoint access, provisioning or installed behavior.
