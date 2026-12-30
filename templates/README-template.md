# Title of the sample

<!--
This is how you want the sample to appear in the samples browser.
Give it a friendly name that describes what it does. Avoid generic terms like
`Microsoft 365` and `SPA` in the title -- because that's what all the samples in
this repo are about.

NOTE on spelling:
"web part", not "webpart" (unless used in a class name)
"SharePoint", not "Sharepoint"
"OneDrive", not "Onedrive"
"PowerShell", not "Powershell"
"JavaScript", not "Javascript"
-->

## Summary

Short summary on functionality and used technologies.

<!--
Please provide a high-quality screenshot of your sample below. It should be
stored in a folder called `assets`. If possible, use a resolution of 1920x1080.
The filename is your choice, but it must match an image reference in
`assets/sample.json`.

You can add as many screenshots as you'd like to help users understand your
sample without having to download and install it.
-->

![Example of a good preview](assets/preview.png)

## Compatibility

<!--
Update the badges below to reflect the environment your sample was built and
tested against. Refer to https://aka.ms/spfx-matrix for SPFx + Node.js
compatibility. Remove any badges that do not apply to your sample (for example,
if your sample is not based on the SharePoint Framework).
-->

![SPFx 1.25 preview](https://img.shields.io/badge/SPFx-1.25_preview-green.svg)
![Node.js v22](https://img.shields.io/badge/Node.js-v22-green.svg)
![Compatible with SharePoint Online](https://img.shields.io/badge/SharePoint%20Online-Compatible-green.svg)

> Don't worry if you're unsure about the compatibility details above. We'll verify them when we review your pull request.

## Applies to

- [SharePoint Framework](https://learn.microsoft.com/sharepoint/dev/spfx/sharepoint-framework-overview)
- [SPFx single-page applications](https://learn.microsoft.com/sharepoint/dev/spfx/single-page-applications/overview)
- [Microsoft 365 tenant](https://learn.microsoft.com/sharepoint/dev/spfx/set-up-your-development-environment)

> Get your own free development tenant by subscribing to the [Microsoft 365 developer program](https://aka.ms/m365/devprogram)

## Contributors

<!--
We use this section to recognize and promote your contributions. Please provide
one author per line -- even if you worked together on it. Include your full name,
not just your GitHub username, and a link to your GitHub profile.
-->

- [Author Name](https://github.com/your-github-account)

## Version history

| Version | Date              | Comments        |
| ------- | ----------------- | --------------- |
| 1.0     | January 1, 2026   | Initial release |

## Prerequisites

<!--
Any special prerequisites? Include any required lists, permissions, app
registrations, licenses, or configuration needed for this sample to work.
Please describe the steps to configure the prerequisites.
-->

## Minimal path to awesome

### Try the ready-built package

1. Download [YOUR-PACKAGE.sppkg](sharepoint/solution/YOUR-PACKAGE.sppkg). On GitHub, select **Download raw**.
2. Have an authorized operator deploy through the SharePoint App Catalog.
3. Replace only the site address in this test URL; replace `YOUR-SPA-COMPONENT-ID` in the template
   with the actual SPA manifest ID before submitting your sample:

```text
https://contoso.sharepoint.com/sites/your-site/_layouts/15/PortableComponent.aspx?componentType=SinglePageApplication&componentId=YOUR-SPA-COMPONENT-ID&enableFeatures=SPFxStandaloneSinglePageApplications
```

No local Node.js installation or build is required to try the included package.
Document preview feature availability, required site permissions, and first-use consent.
SPFx 1.25 SPA tenant features roll out in early 2027; packages do not run until enabled.
Declare additional Copilot, Teams, or Outlook integrations only when actually implemented and tested.

### Build or debug from source

<!--
PRO TIP:
For commands, use `code syntax`.
For button labels, page names, and dialog names as they appear on screen, use **Bold**.
Don't use "click"; use "select" or "use".
Be inclusive and think about accessibility -- don't rely on images alone to describe steps.
-->

- Clone this repository (or [download this solution as a .ZIP file](https://pnp.github.io/download-partial/?url=https://github.com/pnp/spfx-spa-samples/tree/main/samples/YOUR-SOLUTION-NAME) then unzip it)
- From your command line, change your current directory to the directory containing this sample (`YOUR-SOLUTION-NAME`, located under `samples`)
- In the command line run:
  - `npm ci`
  - `npm run start`

Include the production build/test commands, package version, and validation boundaries.
Commit the exact production `.sppkg` using a per-file ignore-rule exception; keep debug,
dependency and intermediate output ignored. Refresh the package when application source changes.

## Demo flows

- [Five-minute business demo](YOUR-SAMPLE-5-Minute-Business-Demo.md)
- [Five-minute technical walkthrough](YOUR-SAMPLE-5-Minute-Tech-Demo.md)

Include both guides and reference them in `assets/sample.json`. Explain how to start, what to
select, what changes, how to reset the local rehearsal, and what the demo does not prove.
Add a longer walkthrough when it helps the scenario.

## Features

Description of the sample with possible additional details beyond the short summary.

This sample illustrates the following concepts:

- topic 1
- topic 2
- topic 3

<!--
Note that better pictures and documentation will increase the sample usage and
the value you are providing for others. Thanks for your submissions in advance!
-->

## Help

<!--
Replace YOUR-SOLUTION-NAME with your sample folder name (e.g. react-my-cool-sample)
and @YOURGITHUBUSERNAME with your GitHub username, prefixed with "@".
-->

Samples are provided as-is with best-effort community support. All issues about this sample are
welcome, including setup, bugs, docs, demos, accessibility, design and improvement ideas.

You can try looking at [issues related to this sample](https://github.com/pnp/spfx-spa-samples/issues) to see if anybody else is having the same issues.

If you encounter any issues using this sample, [create a new issue](https://github.com/pnp/spfx-spa-samples/issues/new).

Generic SPFx/framework issues and SPA-model requests belong at
[https://aka.ms/spfx/issues](https://aka.ms/spfx/issues), not in this sample repository.
For security vulnerabilities, use the repository's private security-reporting policy rather
than a public issue. Never include secrets or private tenant records.

## Disclaimer

**THIS CODE IS PROVIDED _AS IS_ WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING ANY IMPLIED WARRANTIES OF FITNESS FOR A PARTICULAR PURPOSE, MERCHANTABILITY, OR NON-INFRINGEMENT.**

<img src="https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/samples/YOUR-SOLUTION-NAME" />
