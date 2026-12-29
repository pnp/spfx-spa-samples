# Setup, live debug and deployment

[Back to the sample](../README.md) · [Data dictionary](sharepoint-data.md) · [Publishing](publishing.md)

## Prerequisites

- An approved SharePoint Online test web and a valid signed-in browser session.
- Tenant support for `SinglePageApplication` on the exact SPFx preview line
  **1.25.0-beta.0**. Preview availability is an external prerequisite, not supplied by this sample.
- A Node.js version satisfying [package.json](../package.json). The recorded checks used Node 26.13.0.
- For setup: effective Manage Lists and View/Add/Edit Items rights. For normal use: access to
  the required lists. For catalog publication: an authorized operator and approved deployment scope.

Use a disposable web for fresh setup/recovery tests. The consent creates shared illustrative
investment records. Never point an unreviewed debug package at production data.

## Live debug

The local debug bundle runs **inside the authenticated SharePoint page**, using the real SPFx
transport. This is different from the tenant-free fixture harness.

```powershell
npm ci
Copy-Item config\serve.example.json config\serve.json
```

Do not overwrite an existing local serve file without reviewing it. In that ignored copy, replace
`your-site` with your approved site path. Either replace `{tenantDomain}` there, or set the host
for this shell:

```powershell
$env:SPFX_SERVE_TENANT_DOMAIN = 'contoso.sharepoint.com'
npx heft start --nobrowser
```

Keep HTTPS enabled. The template uses **4322** to avoid colliding with other samples; choose a free
port and use it consistently. If a local development certificate is not trusted, use the rig's
supported `npx heft trust-dev-cert` flow and review its native approval. Do not disable certificate,
MIME, CSP or local-network protections to hide a failure.

Open the **Full test URL** printed by Heft. For this component it has the following shape:

```text
https://<tenant>.sharepoint.com/sites/<site>/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=f3c13acf-fd55-4dd5-ab90-7258e92248db&enableFeatures=SPFxStandaloneSinglePageApplications&debugManifestsFile=https%3A%2F%2Flocalhost%3A4322%2Ftemp%2Fbuild%2Fmanifests.js&debug=true&noredir=true
```

Only approve **Load debug scripts** for your trusted local server. Confirm the page actually loaded
`https://localhost:4322/temp/build/manifests.js` and
`https://localhost:4322/dist/dashboard-single-page-application.js`.
Then verify the real site title, live REST reads and absence of the fixture-review label.
Do not run setup merely to smoke-test a ready site's update.

Leave the watch server running only while needed. Stop it with Ctrl+C in its terminal when finished.
Do not start a clean production build in the same workspace while serving a rehearsal; it replaces
generated output and can disrupt the debug page. Build/package in a separate test window after
stopping the watcher or use a separate checkout.

## First use and safe resume

1. Read-only inspection distinguishes new, partial, running and Ready storage.
2. Review the current web, permissions and the **53 illustrative business rows**. No writes occur
   before **Start provisioning**.
3. The coordinator bootstraps the owned setup store and acquires an expiring run-ID/ETag lease.
4. List shells precede lookup fields. Schema mutations are serialized within each list; field
   metadata and default views are read back.
5. Parent IDs resolve before child rows. Existing stable keys are preserved; only missing initial
   rows are inserted. Item batches settle before failure cleanup.
6. Ready requires schema/keys/relationships and a validated live read, not an animation timer.

The bundled GIF communicates activity; text and 116 verified operations communicate actual progress.
Reduced motion uses a static alternative. A two-minute conditional lease uses the actual server
clock and opaque ETag. Competing initializers cannot release another run's lease.

On failure, keep completed work and use **Retry setup** where offered. Do not delete the partially
prepared lists. Known transient schema error `0x8007047E` has a bounded reconciled retry; arbitrary
400/500 responses are not interpreted as missing fields or successful creates. Missing-field
detection uses filtered field collections because SharePoint may return 400 for a missing named field.

## Installed package

```powershell
npm run build
```

This clean-compiles/lints/tests, bundles with webpack, packages and audits
`sharepoint\solution\dashboard-zava-pulse.sppkg`.
The production [dashboard-zava-pulse.sppkg](../sharepoint/solution/dashboard-zava-pulse.sppkg)
is included for ready-built testing; intermediate build/debug output remains ignored.
No local build is required to upload the included package. If rebuilding, use the locally generated
`release\package-evidence.json` to verify exact bytes/hash before upload. The sanitized
[publication fingerprint](../assets/release-evidence.json) records the included package;
always verify the exact bytes you upload.

1. Upload through the approved app catalog and preserve the intended deployment scope.
2. Verify the uploaded bytes, `IsValidAppPackage=true`, **CurrentVersionDeployed=true** and no catalog error.
3. Fetch the new hashed entry: require HTTP 200 and JavaScript content type.
4. Open the destination SPA **without debug parameters**, using the route in the
   [README](../README.md#run-it-against-sharepoint).
5. Inspect the bundle actually loaded. A cached bootstrap can select the previous version even
   after successful publication; use a hard reload to verify, then restore normal caching.
6. Smoke both views/themes, evidence/Escape/focus, source tables and the cap. Confirm no localhost
   resources, no unwanted writes and an intact Ready dataset.

An HTTP 200/204 from Deploy or an "enabled" notification is not sufficient proof. If valid uploads
fail to publish assets, retain the server correlation and review catalog policy with the authorized
operator. A script-blocking catalog issue was encountered during development. Do not change tenant
policy autonomously or work around it by manually replacing hashed assets.

If an authorized rollback is necessary, use supported catalog history and verify the known prior
package hash, actual deployed state, asset HTTP 200 and working SPA. Never use a production site
reset as rollback.

## Recovery

All seven lists are required by the complete financial experience. Recovery is deliberately
restore-first rather than a destructive "make the demo work" shortcut.

| What the app observes | What to do |
|---|---|
| No installation objects, rights verified | Review initial consent; create only after approval. |
| Partial legitimate setup | Check rights/identity, then resume the same stable-key setup. |
| Active lease | Wait for that run; use Check again rather than starting a competitor. |
| Setup missing but business lists survive, or manifest missing | Restore the original configuration. Initial setup is blocked. |
| Required list absent/inaccessible | Check permissions; use Site contents, Open Recycle Bin and Check again. A trimmed result is not proof of deletion. |
| Replaced GUID, foreign ownership, incompatible columns/views/version | Restore the original compatible objects or review a migration. Do not adopt a title match. |
| List exists but is empty, or one row was deleted | Respect the edit; do not reseed. Correct domain integrity deliberately if needed. |
| Transient service failure | Keep clearly labeled older verified data and retry. |
| Confirmed access loss or invalid facts | Stop showing affected figures; resolve access/data before continuing. |

Restoring the original list preserves its identity and relationships. An empty replacement cannot
recover deleted investment history. Re-provisioning or migration is a separately reviewed maintenance
operation, not an automatic application action.

## Validation boundary

The public `1.25.0-beta.0` rebuild has 28 passing application tests and 35 passing local fixture
browser cases. Real SPFx debug ready-site smoke and live setup/recovery evidence describe earlier
private-build source, not tenant validation of this public beta rebuild.
The current installed 1.0.5.0 package, fresh-site optimized setup timing, separate least-privileged
accounts, physical-device accessibility and final keynote acceptance remain open gates in
[todo.md](../todo.md). Do not relabel fixture or debug passes as installed-release evidence.
