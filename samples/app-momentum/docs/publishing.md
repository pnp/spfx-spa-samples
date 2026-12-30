# Publish the Momentum sample

[README](../README.md) · [Gallery metadata](../assets/sample.json) · [Pilot installation](pilot-install.md)

This folder contains the source sample and its tested, ready-built production package.
Copying or downloading it does not grant permissions or deploy anything to a tenant.
The publication destination is `pnp/spfx-spa-samples`, branch `main`, folder `samples/app-momentum`.

## Before opening a pull request

1. Review the repository's template, sample type, author and source/media licenses. Keep the gallery
   entry aligned with the actual `samples/app-momentum` folder.
2. If retargeting the sample, update the repository, branch and folder together. The first command
   below rewrites only the gallery ID and URLs in `assets/sample.json`; it performs no upload.

   ```powershell
   npm run gallery:target -- pnp/spfx-spa-samples main samples/app-momentum
   npm run gallery:check
   ```

3. Use `npm version patch --no-git-tag-version` for a patch release so the npm manifest and lockfile stay aligned. Set the solution and feature versions in `config/package-solution.json` to the matching four-part version. The component manifest's `*` resolves to the npm package version during the build. Add the README version-history entry and keep `updateDateTime` on the current publication date. Refresh the fictional gallery images when the visible experience changes, before rebuilding the package. The first thumbnail is the Board. The gallery check verifies the SPFx sample type, local image paths, PNG dimensions, ordering, README links, App Catalog references and referenced demo files. It does **not** validate remote URLs or a repository-specific ingestion pipeline.
4. In a clean copy, run `npm ci`, `npm run build`, `npm run test:visual` and `npm run gallery:check`. Confirm package resolution using the intended public or approved preview registry. The lockfile keeps pinned versions and integrity hashes without a machine-specific tarball host. A private feed working locally is not proof of public availability.
5. Inspect the generated `.sppkg` for the five catalog screenshots, expected component ID, production assets, notices and Graph scope. Update [the evidence record](../assets/release-evidence.json) for the actual candidate you test. A later build can have a different hash. Check `npm audit` and `npm audit --omit=dev` against the intended registry. Resolve or disclose outstanding advisories; do not force an incompatible SPFx upgrade. Test the hosted sample and partial-download links after publication.

## What belongs in the sample

Keep the application source and media, configuration, npm files, `assets`, `docs`, the three demo scripts, [review harness](../review), [capture and validation scripts](../scripts), [tests](../tests), design references linked by the documentation and the root build/test configuration. Keep the destination repository's standard policies and license.

Include only the production [app-momentum.sppkg](../sharepoint/solution/app-momentum.sppkg)
from the solution output directory. Its exact ignore-rule exception does not include `debug`
or other packages. Do **not** copy `node_modules`, intermediate Heft output, test results,
Playwright reports, browser profiles, credentials or local npm configuration.
The authored creation guidance, delivery tracker and design assets are retained; they are not
proof of current installed-tenant validation. Check the staged file list before publishing.

## Media and attribution

The [gallery](../assets) contains PNGs from the running React app with the fictional FlowPilot project and a fixed example date. The local review banner is outside the captured app. These are not tenant screenshots. The earlier design sheets are static concepts, not release evidence.

| Bundled file | Supplied artwork |
|---|---|
| `src/assets/relay.jpg` | ZavaMesh Photo 1 |
| `src/assets/forge.jpg` | Zava Photo 4 |
| `src/assets/form.jpg` | ZavaMesh Photo 6 |
| `src/assets/pulse.jpg` | ZavaPulse collection, ZavaMesh Photo 2 |
| `src/assets/brand.png`, `white.png` | Zava color and white logotypes |
| `src/assets/steps.gif`, `still.gif` | Local progress indicator and reduced-motion still |

The optimized files are included. The original asset drive is not needed to run the sample. Confirm public redistribution rights, including for any optional design-only portraits and the destination license. Do not imply endorsement or bundle proprietary system fonts.

## Refresh the image set

With dependencies and Chrome installed, run:

```powershell
npm run gallery:capture
npm run gallery:check
```

The [capture script](../scripts/capture-gallery.mjs) starts its own temporary loopback server and browser, uses the real setup wizard, and replaces the nine PNGs. It never attaches to your signed-in session. Inspect the framing, text, legends, dates, phone layout and branding. Assignments can vary. Rebuild the package after changing imagery. Optional gallery pages and thumbnails are separate from the five [App Catalog images](../config/package-solution.json).
