# Publication assets and provenance

[Back to the sample](../README.md) · [Publishing checklist](../docs/publishing.md)

## What these files represent

| Asset | Purpose / provenance |
|---|---|
| [sample.json](sample.json) | Gallery-style sample description, author, framework metadata, source/download links and thumbnails targeting `pnp/spfx-spa-samples`, folder `samples/dashboard-zava-pulse`. URLs become available after publication. |
| [release-evidence.json](release-evidence.json) | Sanitized recorded production fingerprint and validation boundaries. No tenant URL, account token, digest or absolute local path. Rebuild and verify your exact upload. |
| [preview.png](preview.png) | Dark Overview from the working local React fixture review, captured at a 1440x900 viewport. |
| [overview-light.png](overview-light.png) | Matching light Overview. |
| [decision-lab.png](decision-lab.png) | Dark Decision lab with the reference valuation and attribution story. |
| [setup.png](setup.png) | First-use consent from the simulated setup path; not proof of actual list creation. |
| [cap-cash-trace.png](cap-cash-trace.png) | Modeled cap and regional cash trace from the same local review. |

These are real application captures, not generated marketing mockups. Captures can include the
local-review label and use full-page dimensions beyond the viewport. The records are illustrative
Q3 2026 values. They are **not** signed-in host screenshots or proof of a deployed current package.
Operational screenshots, raw REST evidence and tenant-bound helpers remain local and ignored.

To refresh images, run the [browser matrix](../scripts/check-ui.mjs) with the local review server,
review the pixels and copy only the selected publication captures. Preserve provenance and update
the evidence boundaries. Never publish account menus, tenant identifiers, real business data or
claims that fixtures tested permission enforcement.

## Third-party materials and outstanding clearance

- **Space Grotesk:** bundled under the [SIL Open Font License](../src/assets/license-space-grotesk.txt).
  The full notice is also included in the shipped application. Preserve it.
- **World map:** the supplied map derives from public-domain Natural Earth boundaries. Preserve the
  app's attribution and check the exact upstream asset if replacing it.
- **ZavaPulse branding and reference artwork:** supplied with the design. This sample does not
  establish redistribution rights or grant a license to third-party branding. Confirm clearance
  before publishing the images or source assets.
- **Provisioning animation/static frame:** authored for this application; retain them together so
  reduced-motion users get an equivalent experience.
- **Source-code license:** select/confirm the destination repository's applicable license before
  public sharing. No new blanket license is invented by this preparation task.

The [publication checklist](../docs/publishing.md) keeps these manual approvals separate from
automated link, JSON, image and package-fingerprint checks.
