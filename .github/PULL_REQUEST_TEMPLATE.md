# Pull Request

## Description

Describe the scenario and the change.

## Validation

- [ ] The sample builds and runs using its documented steps.
- [ ] The README explains prerequisites, setup, deployment, usage, limitations, and support status.
- [ ] The README ends with the sample-specific `m365-visitor-stats` image tracker using the sample folder name.
- [ ] `assets/sample.json` is complete and matches the README.
- [ ] At least one local image is referenced in `thumbnails`; the first image by ascending `order` is suitable for the catalog.
- [ ] Every referenced image has meaningful alt text and contains no sensitive or personal information.
- [ ] Dates, author attribution, source URL, and download URL are current.
- [ ] Gallery generation includes the sample in both generated README listings; generated tables/counts were not edited by hand.
- [ ] The tested production `.sppkg` is included under `sharepoint/solution/`; only that exact binary is allowlisted.
- [ ] The README has a package download link and a copy/paste SPA test URL using the manifest's component ID.
- [ ] Preview tenant availability and actual shipped host integrations are documented accurately.
- [ ] No debug output, dependencies, secrets, tenant-specific values, or real business data are included.
