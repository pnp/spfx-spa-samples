# Five minutes: from SharePoint context to a React SPA

**Audience:** SPFx and React developers, Microsoft 365 administrators and technical evaluators.

**Story:** follow one render from the SPA host into React, inspect the localhost bundle, then explain the handoff to a production package.

## Starting state

1. Follow [build and debug from source](README.md#build-and-debug-from-source) on a supported Node.js version. Run `npm ci` and `npm run build` before the presentation.
2. Use an approved SharePoint site in a tenant supporting this SPA preview. Replace the example site address in [serve.json](config/serve.json), trust the local certificate if necessary, and start `npm start`.
3. Open the generated debug URL, approve only the trusted localhost scripts, and confirm the local-environment message. Keep browser developer tools open with **Network** and **Sources** available.
4. Prepare the entry point, React component, localization file, test and manifest in the editor. Do not show credentials, request headers, cookies or personal account details.
5. To demonstrate the final deployed step live, have an authorized operator deploy the package before the session. Otherwise show the package and explain that installed-tenant verification is a separate acceptance step.

Stop any Heft watcher before a clean production build in the same folder. Do not install dependencies, deploy packages or make tenant administration changes during the timed presentation.

## 0:00-0:50 | Identify the component and the host

**Show:** the browser URL beside [the component manifest](src/simple-single-page-application.manifest.json).

**Say:**

> "PortableComponent.aspx is the SharePoint host. SinglePageApplication selects the component type, and this GUID identifies the component. It is not the solution ID or the feature ID."

**Action:** match `7f6cbc6f-c060-4da1-981c-bea46548ed87` in the manifest and URL. Point to the different identities in [package-solution.json](config/package-solution.json).

**Expected:** there is one SPA component in the solution. The preview feature parameter does not enable missing tenant functionality or grant access.

## 0:50-1:50 | Trace one render

**Show:** [SimpleSinglePageApplication.tsx](src/SimpleSinglePageApplication.tsx).

**Say:**

> "The thin host reads the current user and web from pageContext. It creates a React root in SharePoint's DOM element, reuses that root on later renders, and unmounts it when the application is disposed."

**Action:** point to `createRoot`, the four properties passed to `Simple`, the `isServedFromLocalhost` branch and `onDispose`.

**Expected:** the displayed person and site come from the current SharePoint context. The localized message distinguishes the script source, not a different authentication system.

## 1:50-2:40 | Keep the view independent

**Show:** [Simple.tsx](src/components/Simple.tsx), [localized messages](src/loc/Simple/en-us.js) and [the component test](src/tests/Simple.test.tsx).

**Say:**

> "The React view accepts typed properties. It does not implement sign-in or call a data service. The test supplies a fictional person and site and checks that localized text is rendered as text rather than executable markup."

**Action:** match the `h2`, site anchor and environment text to the four properties. Point to the test's script-like label and the assertion that no script element exists.

**Expected:** the test matches the tutorial's actual UI. No source edits or tenant writes are needed for this part of the demo.

## 2:40-3:50 | Make localhost debugging visible

**Action:** in **Network**, filter for `localhost:4321`. Show successful responses for:

- `/temp/build/manifests.js`
- `/dist/simple-single-page-application.js`
- `/dist/SimpleSinglePageApplicationStrings_en-us.js`

In **Sources**, find `src/SimpleSinglePageApplication.tsx` through the source map, set a breakpoint in `render()`, then reload. Inspect only the non-sensitive user/site values used by the view, resume execution, and remove the breakpoint.

**Say:**

> "The page and identity still come from SharePoint. Only the development assets come from this HTTPS server. Source maps let us debug the TypeScript rather than the generated bundle."

**Expected:** the page resumes and renders the local-environment message. If the source map is not found, verify the debug URL and server responses rather than changing security settings or disabling certificate validation.

## 3:50-5:00 | Explain the deployment handoff

**Show:** the prebuilt [tutorial-baseline.sppkg](sharepoint/solution/tutorial-baseline.sppkg) and the [production build instructions](README.md#build-tests-and-dependency-checks).

**Say:**

> "The normal build compiles, lints, bundles, tests and packages this solution. An authorized operator enables the package through the App Catalog. The final acceptance test must work with this local server stopped."

**Action:** stop the server with **Ctrl+C**. If the package is already deployed, open a fresh private session using the [nondebug URL](README.md#try-the-ready-built-package), sign in, and confirm the SharePoint environment message with no localhost requests. Otherwise state that deployment has not been demonstrated and leave this as the next acceptance step.

**Expected:** a deployed run says **The app is running on SharePoint as a single-page app**. A build artifact alone is not evidence of tenant availability or successful installation.

## Reset

- Remove breakpoints and close inspection tabs.
- Restart `npm start` for another local rehearsal, using the configured test site.
- For a deployed test, keep the server stopped and use a fresh private session without `debugManifestsFile`, `debug` or `noredir`.
- Restore any temporary local configuration before contributing. Do not commit tenant-specific addresses, credentials or personal screenshots.
- There are no business lists or records to delete.

## Validation boundaries and security

Use the [README checks](README.md#build-tests-and-dependency-checks), including `npm audit` and `npm audit --omit=dev`. The preview toolchain has upstream advisories; a green webpack build does not resolve them. Keep the development server loopback-only, and never describe it as a production host.

This walkthrough demonstrates only the steps you actually execute. The gallery image uses illustrative context, and local debug success does not certify App Catalog deployment, a different tenant, every theme, physical devices, or additional Microsoft 365 integrations.
