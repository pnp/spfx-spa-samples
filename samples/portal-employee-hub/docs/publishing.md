# Publish Microsoft Employee Hub

Publishing source to GitHub and deploying an SPFx package to an app catalog are separate operations. This guide covers the source sample. For the tenant path, use [Deploy for final testing](../README.md#deploy-for-final-testing).

## Publication destination

The [gallery entry](../assets/sample.json) targets `pnp/spfx-spa-samples`, branch `main`,
folder `samples/portal-employee-hub`. It describes the standalone SPA, not the separate legacy
Copilot/web-part product.

If the location changes, update all source/download, raw image and blob reference URLs together.
The README and three demo guides use relative links and move with the folder.

## Reproduce the gallery

Use a supported Node version and installed Microsoft Edge. From the sample root:

```powershell
npm ci
npm run test:visual
npm run gallery:capture
npm run gallery:check
npm run build
```

[Capture](../scripts/capture-gallery-assets.mjs) starts a local Vite server, opens Edge with reduced motion and a fixed rehearsal clock, exercises the sample and writes nine PNGs. It closes the browser and server afterward. No tenant session is required.
Published captures omit the development-only yellow label; the running preview retains it.
Keep local-fixture provenance in the README and metadata rather than adding a marker to the pictures.
Only the screenshot clock is fixed; the deployed app uses the current date.

[Validation](../scripts/validate-gallery-assets.mjs) compares the SPFx version with the manifest dependency, checks the URL patterns and unique thumbnail orders, verifies the PNG names, headers and dimensions, and checks local document links. It does **not** verify remote availability or gallery acceptance. After the move, open the public sample link, one raw image, all three demo links and the partial download while signed out.

## What to include

- Keep source, build configuration, the npm lockfile, local review harness, tests, scripts, public documentation and [gallery assets](../assets/). Include the [release report](../release-evidence.json) with the corresponding source revision.
- Include the tested [portal-employee-hub.sppkg](../sharepoint/solution/portal-employee-hub.sppkg)
  for no-build evaluation. The exact [ignore-rule exception](../.gitignore) keeps debug output
  and other packages excluded. Do not upload `node_modules`, intermediate build output, browser
  profiles, temporary reports, tenant captures, credentials or local registry configuration.
- The authored creation guidance and delivery history are retained as context, not current
  installed-tenant proof. Keep environment-specific paths, tenant details and private notes out
  of public documentation, and follow the repository's license and contribution requirements.
- Review [source media provenance](../src/assets/sources.json), artwork permissions and trademark usage for the destination. Campaign photographs do not identify authors, employees or ticket participants. Retain Natural Earth attribution and dependency notices.
- Rehearse from a clean checkout. Verify both populated and empty previews, then review the phone, dark-mode and support screenshots at full size. Do not claim physical-device validation, tenant provisioning success or catalog publication based on local captures.

## Updating the sample

After changing a label or workflow, update the corresponding presenter step and browser test before recapturing. After changing the release, align npm, lockfile, solution and feature versions, preserve product and component IDs, refresh `updateDateTime`, rebuild and review the regenerated report. Never reuse another sample's package IDs, screenshots or test counts.
