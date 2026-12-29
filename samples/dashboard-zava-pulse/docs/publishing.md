# Prepare the sample for GitHub

[Back to the sample](../README.md) · [Delivery tracker](../todo.md) · [Asset provenance](../assets/README.md)

## Current publication state

The sample content is prepared for review, **not submitted or pushed**.
[sample.json](../assets/sample.json) targets `pnp/spfx-spa-samples`, branch `main`,
folder `samples/dashboard-zava-pulse`. Source, download, screenshot and reference URLs
use that destination. The metadata describes only the shipped SharePoint SPA.

Do not treat passing local documentation checks as legal clearance, tenant validation or gallery
schema acceptance. Review the destination repository's contribution requirements.

## Public content

| Content | Reader |
|---|---|
| [README](../README.md), screenshots and [sample metadata](../assets/sample.json) | Someone deciding whether to try the sample. |
| [Business](../Closing-Bell-5-Minute-Business-Demo.md), [technical](../Closing-Bell-5-Minute-Tech-Demo.md) and [extended](../Closing-Bell-10-Minute-Demo.md) demos | Presenter and reviewer. |
| [Setup/deployment](setup-and-deployment.md), [data](sharepoint-data.md), [architecture](architecture.md) | Installer, maintainer and developer. |
| [todo.md](../todo.md) and [sanitized evidence](../assets/release-evidence.json) | Contributor distinguishing verified work from open gates. |
| [serve template](../config/serve.example.json) | A new developer configuring their own approved web. |
| [Ready-built package](../sharepoint/solution/dashboard-zava-pulse.sppkg) | A tester deploying the sample without a local source build. |

The source sample is not an npm library: `private: true` remains intentional.
The standalone SPA does not need Copilot, Teams, agent or web-part packages.

## Maintain the gallery metadata

1. Keep the source `url` aligned with the exact GitHub **tree** URL, branch and sample folder.
2. Keep `downloadUrl` on the same folder and each thumbnail on the corresponding **raw** asset.
3. Update the business/architecture **blob** references, stable sample name if the destination
   convention differs, author attribution, dates and the destination's accepted sample taxonomy.
4. Keep `PUBLISHING-STATUS` truthful about remaining artwork and installed-tenant acceptance gates.
5. Keep thumbnail alternative text and fixture provenance. Do not claim signed-in screenshots
   merely because real SharePoint testing also occurred.

Do not populate these fields with an unrelated repository just to make a validator green.

## Keep local operational material out

The sample's ignore rules exclude:

- The real `config\serve.json`; use the checked-in example as the starting point.
- Detailed local investigation/history, previous operational README and raw review evidence.
- Tenant-bound authenticated test hosts and their builder. They are not portable sample features.
- Other generated packages, output folders, logs, dependency trees and absolute-path release reports.

The production [dashboard-zava-pulse.sppkg](../sharepoint/solution/dashboard-zava-pulse.sppkg)
is deliberately included for ready-built testing. Its ignore-rule exception does not include
the packaging `debug` directory or other `.sppkg` files. Rebuild and revalidate this package,
and deliberately refresh the sanitized release evidence, whenever application source changes.

The reusable authoring guide remains available, but its inactive legacy reference does not change
the shipped SPA scope. No tenant policy changes, permission grants or catalog operations are
authorized by moving files into GitHub.

After moving the folder, inspect the **actual staged list**, not only the ignore file:

```powershell
git --no-pager status --short
git --no-pager diff --cached --name-only
git --no-pager diff --cached --check
```

Git ignores do not protect files that were already tracked or manually uploaded. If an existing
repository tracked local files, review removal from the index without deleting the working copies.
Do not publish secrets, account data, tenant-specific screenshots, local test URLs or raw failure
logs. Do not initialize a new repository or commit on the author's behalf without approval.

## Validation commands

```powershell
npm run check:docs
npm run check:publish
```

`check:docs` validates local Markdown links/anchors, metadata shape, thumbnail PNGs,
SPFx/package versions and the locally available package fingerprint. It also reports whether
destination placeholders or a draft status remain.

`check:publish` performs the same checks and **fails while draft destination markers remain**.
It does not upload, change metadata, contact GitHub, create a commit or certify rights.

Run the normal application/build/browser gates separately. Stop a local debug watcher before
clean production builds in the same working folder. The public evidence is a recorded baseline;
update it deliberately after a new successful build/test run, not by labeling an older installed
release as the current package.

## Manual release checklist

- [ ] Real destination URLs, accepted gallery taxonomy and author attribution confirmed.
- [ ] Applicable repository/source license confirmed and present at the destination.
- [ ] Branding, reference artwork, screenshots and other third-party redistribution rights cleared.
- [ ] Screenshot pixels reviewed; no sensitive data, account UI or unapproved reference changes.
- [ ] Clean source checkout builds using the documented supported runtime/feed, with no local files.
- [ ] Dependency advisories reviewed within the approved scope; no silent suppression.
- [ ] Exact upload hash, catalog identity/scope, deployed status and actual new JavaScript verified.
- [ ] Fresh non-debug installed SPA works without localhost resources or fixture fallback.
- [ ] Current-version setup/recovery, separate user permissions and accessibility gates reviewed.
- [ ] Timed demo, safe edit/restoration, fallback disclosure and human visual acceptance complete.
- [ ] Staged-file review and destination repository's checks pass before sharing publicly.
