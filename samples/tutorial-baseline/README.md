# Simple: first SPFx SPA Tutorial

**The completed Microsoft Learn first-SPA tutorial.** Greet the signed-in person, show the current SharePoint site, and see exactly what changes between localhost debugging and a deployed application.

[Ready-built package](sharepoint/solution/tutorial-baseline.sppkg) | [Official tutorial](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/single-page-applications/build-your-first-spa) | [Five-minute demo](Tutorial-Baseline-5-Minute-Business-Demo.md) | [Technical walkthrough](Tutorial-Baseline-5-Minute-Tech-Demo.md)

![Simple with a welcome illustration, a personalized greeting, a local development message, the current site and SPFx learning links](assets/preview.png)

## Summary

This is the outcome of [Build and deploy your first SharePoint Framework single-page application](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/single-page-applications/build-your-first-spa), not a larger business application. It keeps the tutorial's React 18 welcome view and thin SPFx host so you can follow the code from SharePoint context to the rendered page.

The host provides the current user, web and DOM element. The React component displays that information, a localized environment message and links to learning resources. It does not create lists, write site data, change the homepage, or require an application-specific backend.

The package developer is **Contoso**, with [Community home](https://aka.ms/community/home) as its website, consistent with the other samples.

The gallery preview uses illustrative user and site labels. It shows the local-debug experience, not proof of an installed production package.

## Compatibility and prerequisites

![SPFx 1.25.0-beta.0](https://img.shields.io/badge/SPFx-1.25.0--beta.0-blue)
![React 18](https://img.shields.io/badge/React-18-blue)
![SharePoint Online preview](https://img.shields.io/badge/SharePoint_Online-preview-orange)

| Area | Requirement |
|---|---|
| Framework | SPFx **1.25.0-beta.0**, React **18.3.1** and TypeScript **5.8.3**. See [package.json](package.json). |
| Node.js | Node 22.14+ within 22, 24.12+ within 24, or 26.x, as declared in `engines`. Development was verified with Node **26.13.0** and npm **11.20.0**. |
| SharePoint | An existing SharePoint Online test site in a tenant supporting this exact SPA preview, with permission to access the site and debug SPFx components. |
| Deployment | An authorized App Catalog operator. Site-specific deployment also requires permission to add the app to the destination site. |
| Application permissions | No additional Graph or SharePoint API permission requests. The sample uses the current user's existing SharePoint context and does not grant site access. |

**Preview availability:** the server-side SPA features roll out in early 2027. Installing preview npm packages or deploying the package does not enable the feature in an unsupported tenant. See the [official SPA overview](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/single-page-applications/overview).

Only the **SharePoint single-page application host** is implemented here. The learning links describe wider SPFx capabilities; this sample does not ship a Copilot component, Teams app, Outlook integration, or a tenant-free standalone preview.

## Try the ready-built package

1. Download [tutorial-baseline.sppkg](sharepoint/solution/tutorial-baseline.sppkg). On GitHub, select **Download raw**. No Node.js installation or local build is required to try it.
2. Have an authorized operator upload and enable the package in the SharePoint App Catalog. The solution name is `tutorial-baseline-spa-solution`, and its package version is **1.0.1.0**.
3. If deployment is site-specific, add the app from **From my organization** to the approved test site and wait for installation to finish. Tenant-wide deployment can make it available without that additional site installation.
4. Open the following URL in a fresh browser session. Replace only `https://contoso.sharepoint.com/sites/your-site` with the destination web, including any subweb:

```text
https://contoso.sharepoint.com/sites/your-site/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=7f6cbc6f-c060-4da1-981c-bea46548ed87&enableFeatures=SPFxStandaloneSinglePageApplications
```

`componentId` is the ID in the [SPA component manifest](src/simple-single-page-application.manifest.json), not the solution or feature ID. The preview feature parameter selects the host feature; it does not bypass rollout or permissions. You do not create a page or add a web part.

### Verify the deployed package

Stop any local development server. Use a fresh private browser window, sign in, and open the nondebug URL above. Confirm:

- The greeting uses the signed-in person's display name.
- The site title and link match the destination web.
- The environment message says **The app is running on SharePoint as a single-page app**.
- There is no debug prompt and no request to `localhost:4321` in browser Network tools.

Do not include `debugManifestsFile`, `debug`, or `noredir` in a deployed test URL. Local debugging success does not replace this installed-package acceptance check.

## Build and debug from source

Clone this repository or [download this sample's source](https://pnp.github.io/download-partial/?url=https://github.com/pnp/spfx-spa-samples/tree/main/samples/tutorial-baseline). From the repository root:

```powershell
Set-Location samples\tutorial-baseline
npm ci
npm run build
```

`npm install` is also supported for the tutorial's first-install flow. The committed lockfile makes `npm ci` the reproducible contributor path. The build compiles TypeScript, lints, bundles with webpack, runs Jest tests, and packages the production solution.

### Local debugging in SharePoint

1. Edit [config/serve.json](config/serve.json). Replace the example site address in `initialPage` with your full test-web URL. Keep the component ID and query parameters.
2. If needed, trust the development HTTPS certificate, then start the server:

   ```powershell
   npx heft trust-dev-cert
   npm start
   ```

3. Keep the terminal running. If the browser does not open, use the URL below with your own site address.
4. If prompted, allow your trusted SharePoint site to access the local network and select **Load debug scripts** only after checking that the source is your localhost server.

```text
https://contoso.sharepoint.com/sites/your-site/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=7f6cbc6f-c060-4da1-981c-bea46548ed87&enableFeatures=SPFxStandaloneSinglePageApplications&debugManifestsFile=https%3A%2F%2Flocalhost%3A4321%2Ftemp%2Fbuild%2Fmanifests.js&debug=true&noredir=true
```

The page still runs in SharePoint. **https://localhost:4321** serves the debug manifests, scripts, artwork and source maps, not a separate standalone application. The message should say **The app is running on your local environment as a SharePoint single-page app**.

Open [the debug manifests](https://localhost:4321/temp/build/manifests.js) to check certificate trust and server availability. In browser developer tools, use the source map to set a breakpoint in [SimpleSinglePageApplication.tsx](src/SimpleSinglePageApplication.tsx). Saving source changes triggers an incremental build.

Use `npm start -- --nobrowser` to suppress automatic browser launch. Stop the watcher with **Ctrl+C** before running a clean production build in the same folder.

### Build, tests and dependency checks

```powershell
npm test
npm run build
npm audit
npm audit --omit=dev
```

The [component test](src/tests/Simple.test.tsx) covers the contextual greeting, site link, environment message and React's text escaping. `npm run package-solution` can package existing production bundles separately, but use `npm run build` when preparing a release.

The pinned preview toolchain currently reports upstream dependency advisories, including [a critical development-server dependency advisory](https://github.com/advisories/GHSA-v36f-rjg3-3v46). A successful build is not a clean security audit. Review current audit output before use, keep the debug server on localhost, and do not apply `npm audit fix --force` blindly across the aligned SPFx packages.

On **30 December 2026**, `npm audit --omit=dev` reported **13 moderate findings**, with no high or critical production findings. The full dependency tree reported **78 findings: 2 low, 62 moderate, 13 high and 1 critical**. These counts describe the pinned preview dependency graph, not installed-tenant acceptance or a security approval.

The production [tutorial-baseline.sppkg](sharepoint/solution/tutorial-baseline.sppkg) is intentionally included for easy testing. Its exact filename is allowlisted in [.gitignore](.gitignore); dependencies, debug output and other generated files remain ignored. Rebuild the package whenever application source or bundled media changes.

## How it works

| File | Responsibility |
|---|---|
| [SimpleSinglePageApplication.tsx](src/SimpleSinglePageApplication.tsx) | Extends `BaseSinglePageApplication`, reads current-web context, creates one React root, chooses the environment message, and unmounts on disposal. |
| [Simple.tsx](src/components/Simple.tsx) | Renders the welcome view from four typed properties without owning authentication or SharePoint transport. |
| [Simple.module.scss](src/components/Simple.module.scss) | Constrains the welcome image and uses SharePoint theme tokens for text and links. |
| [Localized messages](src/loc/Simple/en-us.js) | Defines the local/deployed environment messages and site-context label. |
| [Component manifest](src/simple-single-page-application.manifest.json) | Declares the `SinglePageApplication` type and the component ID used in launch URLs. |
| [Build configuration](config/config.json) | Connects the TypeScript entry point, component manifest and localized resources. |
| [Solution configuration](config/package-solution.json) | Defines the package identity, version and production `.sppkg` target. |

There is one SPA in this solution. Keep its component, solution and feature IDs distinct. The sample has no data provisioning or reset operation; a page reload reads the current SharePoint context again.

## Demo flows

- [Five-minute business demo](Tutorial-Baseline-5-Minute-Business-Demo.md): explain a site-aware application, inherited identity and the boundary of this tutorial.
- [Five-minute technical walkthrough](Tutorial-Baseline-5-Minute-Tech-Demo.md): trace context through React, inspect local bundles and source maps, and explain the packaged-host handoff.
- [Official step-by-step tutorial](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/single-page-applications/build-your-first-spa): recreate this result from the SPFx CLI template.

Each demo includes preparation, exact actions, expected results, reset guidance and validation boundaries.

## Validation boundaries

Local HTTPS debugging has been exercised in SharePoint, including loading the generated manifests, application bundle, localized strings and TypeScript source maps. The production package is built and its archive contents checked locally.

An App Catalog deployment and a clean, server-off installed-package run remain acceptance steps for each target tenant. Review keyboard navigation, narrow layouts and the site's light/dark theme before presenting. Automated checks and a neutral gallery capture do not certify every tenant, browser or physical device.

## Version history

| Version | Date | Change |
|---|---|---|
| 1.0.1 | 2026-12-30 | Updated the solution name to `tutorial-baseline-spa-solution`, aligned the npm/component version with the solution version, and rebuilt the production package. |
| 1.0.0 | 2026-12-30 | Prepared the completed first-SPA tutorial source with gallery metadata, a neutral preview, timed demo guides and a ready-built production package. |

## Contributors and attribution

- [Vesa Juvonen](https://github.com/VesaJuvonen)
- The implementation follows the [Microsoft Learn tutorial](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/single-page-applications/build-your-first-spa). The welcome artwork is the tutorial's [supplied image](https://github.com/SharePoint/sp-dev-docs/blob/main/assets/spa/welcome-light.png).

## Help

This community sample is provided as-is. [Sample issues and feedback](https://github.com/pnp/spfx-spa-samples/issues/new/choose), including setup, documentation, demos and accessibility, are welcome here. Generic SPFx/framework and SPA-model issues belong at [aka.ms/spfx/issues](https://aka.ms/spfx/issues).

Use the repository's [private security-reporting policy](../../SECURITY.md) for vulnerabilities. Never post credentials or private tenant records. See the [contribution guide](../../CONTRIBUTING.md) for publication requirements.

## Disclaimer

**THIS CODE IS PROVIDED _AS IS_ WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING ANY IMPLIED WARRANTIES OF FITNESS FOR A PARTICULAR PURPOSE, MERCHANTABILITY, OR NON-INFRINGEMENT.**

<img src="https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/samples/tutorial-baseline" />
