# Run a SharePoint pilot

[README](../README.md) · [Architecture](architecture.md) · [Demo preparation](designer-rehearsal.md)

Start with [local review](../README.md#try-it-locally) if you only need to see the UI. **The instructions below use a real site.** Installing the app, granting Graph permissions, creating lists and adding demonstration records are separate decisions. This sample is built against a preview SPFx release.

## Prerequisites

- Use a dedicated SharePoint Online test web supporting `SinglePageApplication` and the matching beta runtime. Confirm the exact web, not just the tenant. Obtain permission before deploying or writing. Avoid production team sites.
- Use a Node version allowed by [package.json](../package.json), npm and access to every locked dependency. If the registry cannot resolve a preview package, verify its availability with the preview provider. Do not mix SPFx release lines or commit registry credentials.
- Use a site owner with **direct membership in the web's associated Owners group**, Manage Lists and View/Add/Edit Items. Membership through a nested or directory group may not be recognized by the current check. A contributor with Manage Lists alone does not pass. Test with a second, less privileged account.
- The [package](../config/package-solution.json) requests delegated Microsoft Graph `User.ReadBasic.All` for directory search and profile images. Check existing grants and organizational policy before an authorized administrator approves anything. Basic board access is via SharePoint. If directory lookup is unavailable, use **Search site users instead** when permitted. This narrower search is not a full directory.

## 1. Download or build the package

For a no-build evaluation, download the included
[app-momentum.sppkg](../sharepoint/solution/app-momentum.sppkg), selecting **Download raw** on
GitHub. The package still requires an authorized deployment and a tenant with the SPA feature
enabled. SPA tenant features roll out in early 2027; check the
[official overview](https://learn.microsoft.com/sharepoint/dev/spfx/single-page-applications/overview).

If changing the source, rebuild from this sample's root:

```powershell
npm ci
npm run build
npm run test:visual
Get-FileHash .\sharepoint\solution\app-momentum.sppkg -Algorithm SHA256
```

Use Chrome for the browser suite. Stop watch processes and free the review port before these commands.
Inspect the package contents and dependency advisories. Preserve the exact package hash,
intended deployment scope and previous working release.

## 2. Choose a host

**Local SPFx debug:** use an already approved development certificate. Configure the tenant domain in [serve.json](../config/serve.json) or use the supported environment variable. From the sample folder, run `npm start -- --nobrowser`. Open the URL below in the intended web and append the query parameters emitted by Heft, changing their leading `?` to `&`. The configured local HTTPS port is **4339**. Check the manifest's component ID and approve only the expected local debug scripts. Do not bypass TLS or browser security controls.

**Installed package:** an authorized operator adds the `.sppkg` to the appropriate App Catalog and enables it at the approved scope. Review the package's `skipFeatureDeployment` behavior. If the selected scope requires a site installation, add it to the test site. Review the requested Graph scope separately. Verify successful asset publication and the currently deployed version, not just a successful upload.

For either host, replace the example host and site path with your destination. Keep the site path before `/_layouts/15/`:

```text
https://contoso.sharepoint.com/sites/your-site/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=7e7c0f93-0b9f-41d1-a827-4a526b5fa0f6&enableFeatures=SPFxStandaloneSinglePageApplications
```

An installed-package check needs a **fresh, non-debug tab**, no debug parameters, no localhost asset requests, the intended hashed entry and decoded images. A working Heft session is not installed-package evidence.

## 3. Provision and verify

1. On first entry, check the displayed web and permission status. No configuration changes occur until **Start provisioning**.
2. Enter the project and brief, choose a look, select eligible people, name the ordered stages and supply at least two dated milestones. Selecting a person does not grant site access.
3. Choose announcements and optional fictional content independently. Leave samples off for an empty workspace. With samples enabled, the assignments refer to real roster members. Verify that this is appropriate for the site.
4. Review the destination and counts. After confirming, wait for the live read-back and Board. In Site contents verify [the expected lists and relationships](architecture.md#what-lives-where). No homepage change is required.
5. With an approved test item, capture a title, advance it, supply an owner and date, then reopen it from a second browser. Check that an older editor cannot silently overwrite a new change. Revisit the project without repeating setup.
6. Check Board, Roadmap, Brief, Progress and the optional Announcements reader. Test a visitor, contributor and owner separately. Validate native date input and scrolling on real phones. Lists inherit site permissions: direct list edits can bypass app-level rules. Avoid confidential or regulated records.

## Recovery

| Symptom | Next safe action |
|---|---|
| Setup disabled | Verify associated Owners membership and effective rights on this web. Use **Check again**. Do not grant broad permissions merely to test the UI. |
| Setup interrupted | Preserve the lists. Retry to inspect the approved inputs; resume after the previous run releases its lease or expires. Keep the correlation ID if the problem persists. |
| Missing list | Check permissions, Site contents and the Recycle Bin. Restore the original first. **Review re-provisioning** is only for eligible empty Work or Announcements storage. It does not recover deleted records. |
| Incompatible schema or broken lookup | Stop. Restore the original configuration and parent lists or plan a reviewed migration. Do not rename unrelated lists, edit stable keys or guess replacement IDs. |
| Changes not visible | Use **Refresh**. Check the current site, role, loaded version and last successful check. On a transient failure, the screen can show older data with a warning. |
| Local works, installed fails | Verify the deployed version, catalog errors, JS content type, image URLs and any lingering debug parameters. Do not weaken browser policy or replace shared catalog files as a shortcut. |

**Rollback:** stop debug mode by closing the debug tab and stopping Heft. For a published release, use the authorized catalog procedure to restore the recorded previous build and verify a fresh session. App rollback is not list rollback. Keep project data intact and assess schema compatibility before downgrading. Any cleanup of shared rows or removal of lists requires separate authorization.
