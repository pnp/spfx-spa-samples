# Publish Depot Dispatch as a GitHub sample

The [gallery entry](../assets/sample.json) uses a single-entry array.
It describes a SharePoint SPA only. Publishing the source
does not install the solution or make a SharePoint site public.

## Publication destination

The gallery entry targets [pnp/spfx-spa-samples](https://github.com/pnp/spfx-spa-samples),
branch `main`, folder `samples/portal-depot`. Its source, download, screenshot and
reference URLs use that destination. If the branch or folder changes, update all
`tree`, `raw`, `blob` and nested download URLs together.

Confirm the author, `source`, unique sample name and SPA type against the destination
gallery's conventions. Keep the SPFx version aligned with [package.json](../package.json).
The dates describe the sample, not the fictional shift.

## Before making the branch public

- Confirm redistribution rights for the supplied imagery, branding and screenshots.
  Retain the [font license](../src/assets/RobotoCondensed-LICENSE.txt). Confirm the
  repository license applies to the contribution; do not assume it covers third-party art.
- Test `npm ci` in a clean environment using the public npm dependencies in the
  lockfile. The SPA runtime is beta; keep all SPFx packages aligned on
  `1.25.0-beta.0`. Never commit registry credentials or a personal `.npmrc`.
- Stage source, configuration, tests, preview, assets, scripts, manifests, lockfile
  and public guides, including the authored [creation guidance](../agentic-creation-rules-spa.md)
  and [implementation ledger](../todo.md). Include the ready-built
  [portal-debot.sppkg](../sharepoint/solution/portal-debot.sppkg) for testing without a local build.
  Review the staged list in the destination repo. Exclude dependencies, other generated output,
  debug files, browser reports and scaffold execution logs.
- From the sample directory, run `npm run build`, `npm run inspect-package` and
  `npm run test:ux` sequentially. Use the [installation guide](../README.md#install-and-first-use-in-sharepoint)
  for a separate authorized tenant test. Keep preview and installed results distinct.
  Include the newly validated package whenever application source changes; do not retain
  an older binary beside newer source.
- Open the rendered README in GitHub. Check all three scripts and seven images,
  including the phone layout. Test the gallery download, raw images and reference
  links without a signed-in session once the branch is public.

## Refresh the gallery

Use the [local preview](../README.md#review-it-locally) with fictional content and
keep the fixture banner visible. Capture at 1440 × 960, except `phone.png` at
390 × 844. Start with North. Capture R-412 selected **before** saving, the queue
**after** saving, then Quay and its prepared slip in dark mode. Open a fresh
`?setup=1` tab and select the sample checkbox without submitting. Match the PNG
names, order and alt text in the metadata. Never include real tenant or personal data.
