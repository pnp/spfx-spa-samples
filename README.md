# Microsoft 365 SPAs - powered by SPFx

[![Microsoft 365 SPAs - Your next big idea. At home in Microsoft 365.](assets/microsoft-365-spas.svg)](https://pnp.github.io/spfx-spa-samples/)

**[Explore the sample gallery](https://pnp.github.io/spfx-spa-samples/)** ·
[Get started](https://pnp.github.io/spfx-spa-samples/getting-started/) ·
[Contribute a SPA](CONTRIBUTING.md)

Community-built business apps for Microsoft 365: employee portals, operational workspaces,
dashboards and more. Build a complete application experience with the web stack you know,
while Microsoft 365 provides automatic tenant hosting, existing sign-in, permissions and
configured governance.

- **Automatic hosting:** packaged UI hosting is included with a Microsoft 365 license that
  includes SharePoint Online. No separate frontend web server or hosting plan is required.
- **Built-in SSO:** reuse Microsoft 365 identity and the signed-in user's existing access.
- **Enterprise foundations:** use existing content, permissions and configured tenant policies.
- **Microsoft 365 reach:** reuse UI and business logic through host-specific Copilot, Teams,
  and Outlook integrations. An SPA URL alone does not configure those hosts; the current samples ship as SPAs.

> **Public preview:** SPFx 1.25 SPA tenant features roll out in early 2027. Installing preview
> packages does not enable them in a tenant. Read the
> [official SPA overview](https://learn.microsoft.com/sharepoint/dev/spfx/single-page-applications/overview).
> Optional APIs, backends, and host licenses can have separate costs.
>
> This is a community effort. Samples are provided as-is, not as officially supported products.
> See [support](SUPPORT.md), [security reporting](SECURITY.md), and the [code of conduct](CODE_OF_CONDUCT.md).

## Fast path to testing

Ready-built production packages are included under each sample's `sharepoint/solution/` folder.
No local Node.js installation, dependency restore or build is required to try them.
Download a package below (on GitHub, select **Download raw**), upload it to your approved SharePoint
App Catalog, then follow the sample's README and copy/paste test URL.
Tenant support for SPFx `1.25.0-beta.0` SPAs, site permissions and first-use consent still apply.

## Samples

| Sample | Description | Ready-built package |
| --- | --- | --- |
| [Microsoft Employee Hub](samples/portal-employee-hub) | An editorial employee portal connecting Home, HRWeb and TechWeb with news, learning and support journeys. | [portal-employee-hub.sppkg](samples/portal-employee-hub/sharepoint/solution/portal-employee-hub.sppkg) |
| [Momentum](samples/app-momentum) | A project workspace with a shared board, milestones, progress charts and team announcements. | [app-momentum.sppkg](samples/app-momentum/sharepoint/solution/app-momentum.sppkg) |
| [Depot Dispatch](samples/portal-depot) | A Microsoft 365 depot portal with shift handovers, receipt matching and employee services. | [portal-debot.sppkg](samples/portal-depot/sharepoint/solution/portal-debot.sppkg) |
| [Closing Bell](samples/dashboard-zava-pulse) | A Microsoft 365 investment committee dashboard with portfolio performance, capital flows and risk. | [dashboard-zava-pulse.sppkg](samples/dashboard-zava-pulse/sharepoint/solution/dashboard-zava-pulse.sppkg) |

## Contribute your next great idea

Use the [contribution guide](CONTRIBUTING.md), [README and metadata templates](templates/README.md),
and [agentic SPA creation guidance](assets/agentic-creation-rules-spa-golden.md).
Include a documented, tested source project, ready-built production package, copy/paste launch URL,
meaningful screenshots, and business/technical demo flows. Every sample detail page links its
timed walkthroughs for presenters and developers. Pull requests validate metadata, README trackers, the gallery build,
and desktop/mobile accessibility.

[![Microsoft 365 and Power Platform Community contributor badge](assets/badge-contributor.png)](https://aka.ms/community/recognition)

## Develop the gallery

The static Astro site lives in `site`. It generates its catalog, optimized screenshots and
downloadable packages directly from sample metadata and the configured production artifacts.
No sample dependencies or tenant connection are needed to build the gallery.

```powershell
Set-Location site
npm ci
npm run dev
```

For production validation:

```powershell
npm run validate:readme-trackers
npm test
npm run check
npm run build
npx playwright install chromium
npm run test:e2e
```

Use a supported Node.js version (22.19 or newer; see `site/package.json`).
The browser installation is a one-time gallery-test prerequisite. On Linux, use
`npx playwright install --with-deps chromium` if browser system dependencies are missing.
The GitHub Pages base path is `/spfx-spa-samples/`.
`main` changes trigger [.github/workflows/deploy-gallery.yml](.github/workflows/deploy-gallery.yml);
pull requests run [.github/workflows/validate-gallery.yml](.github/workflows/validate-gallery.yml)
with read-only repository permissions. Deployment identity and the catalog fingerprint are
checked against the live public site after publishing.

## Introduction videos

Introduction and walkthrough videos will be linked on the
[getting started page](https://pnp.github.io/spfx-spa-samples/getting-started/) when published.
`site/public/videos/` is reserved for future media. No placeholder video is presented as a
working tutorial.

## Community

[Community home and calls](https://aka.ms/community/home) ·
[Contributor recognition](https://aka.ms/community/recognition) ·
[Report a sample issue](https://github.com/pnp/spfx-spa-samples/issues/new/choose)

See the [asset provenance](assets/README.md) before reusing branding or photography.
