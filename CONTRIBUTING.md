# Contributing to Microsoft 365 SPAs

Thank you for your interest in contributing! This repository thrives on community contributions, and we welcome new samples, improvements to existing samples, bug fixes, and documentation updates.

This project welcomes contributions and suggestions. Most contributions require you to agree to a Contributor License Agreement (CLA) declaring that you have the right to, and actually do, grant us the rights to use your contribution. For details, visit [https://cla.opensource.microsoft.com](https://cla.opensource.microsoft.com).

When you submit a pull request, a CLA bot will automatically determine whether you need to provide a CLA and decorate the PR appropriately (e.g., status check, comment). Simply follow the instructions provided by the bot. You will only need to do this once across all repositories using our CLA.

This project has adopted the [Microsoft Open Source Code of Conduct](https://opensource.microsoft.com/codeofconduct/). For more information see the [Code of Conduct FAQ](https://opensource.microsoft.com/codeofconduct/faq/) or contact [opencode@microsoft.com](mailto:opencode@microsoft.com) with any additional questions or comments.

## Before you start

- Search the [existing samples](./samples) and [open issues](https://github.com/pnp/spfx-spa-samples/issues) to avoid duplicating work.
- For larger contributions, consider [opening an issue](https://github.com/pnp/spfx-spa-samples/issues/new) first to discuss your idea with the maintainers.
- Make sure any third-party libraries you use are licensed in a way that allows redistribution as part of an open source sample.

## Contributing a new sample

1. **Fork** this repository and create a working branch for your contribution.
2. **Create a new folder** under [`samples`](./samples). Use a descriptive, lowercase, hyphen-separated folder name (for example, `operations-desk`).
3. **Add your source code** to the folder, including everything required to build and run the sample.
4. **Add a `README.md`** based on [`templates/README-template.md`](./templates/README-template.md). Replace every placeholder with information specific to your sample.
5. **Create a mandatory `assets` folder** inside your sample. Every sample must include this folder.
6. **Add a `sample.json`** based on [`templates/sample-template.json`](./templates/sample-template.json) **into the `assets` folder**, filling in the metadata for your sample. This file is required.
7. **Add at least one gallery image** (and optionally additional screenshots or a video link) into the same `assets` folder. Reference every gallery image in `sample.json`; the first image by ascending `order` becomes the catalog preview. No specific filename is required.
8. **Test thoroughly** to confirm the sample builds and runs from a clean clone using only the steps documented in your `README.md`.
9. **Include the tested production `.sppkg`** under `sharepoint/solution/`, with an exact per-file ignore-rule exception. Keep `debug`, intermediate output, dependencies, and secrets ignored. Explain how to download, deploy, and open the sample without building locally.
10. **Document the real host scope.** Declare `SPFx-SinglePageApplication` in metadata. An SPA URL does not itself ship Copilot, Teams, or Outlook integrations; document and test any additional host implementations separately.
11. **Provide business and technical demo flows.** Include short, repeatable Markdown walkthroughs
    with a starting state, exact actions, expected results, reset guidance and validation boundaries.
    Link them in `sample.json`'s `references` using demo/walkthrough names so the gallery can expose them.
    See Momentum's [business](samples/app-momentum/Momentum-5-Minute-Business-Demo.md) and
    [technical](samples/app-momentum/Momentum-5-Minute-Tech-Demo.md) guides as examples.

The root sample table and `samples/README.md` are generated automatically. Run
`npm run generate:indexes` from `site`, or any normal gallery generation/build command, to
refresh them locally. Do not hand-maintain listings or sample counts.
After a merge, the trusted-main publishing job refreshes and commits the two index files,
then builds and deploys that exact commit. Pull request validation remains read-only,
including for forks; it generates and validates listings in the job workspace.

Use this allowlist pattern in the sample's `.gitignore`, after its generated-output rules:

```gitignore
!/sharepoint/solution/
/sharepoint/solution/*
!/sharepoint/solution/your-sample-name.sppkg
```

Replace the filename with `config/package-solution.json`'s production target. Do not broadly
unignore the solution directory's debug files or every `.sppkg`.

### Folder structure for a sample

The `assets` folder is mandatory and must contain `sample.json` plus at least one image referenced by its `thumbnails` collection.

```text
samples/
└── your-sample-name/
    ├── assets/
    │   ├── sample.json   (required)
    │   └── component-overview.png   (example gallery image)
    ├── src/
    ├── config/
    │   └── package-solution.json
    ├── sharepoint/
    │   └── solution/
    │       └── your-sample-name.sppkg
    └── README.md
```

### README view tracking

Every sample `README.md` must end with exactly one sample-specific view tracker. Replace `your-sample-name` with the sample folder name and keep this as the final nonblank line:

```html
<img src="https://m365-visitor-stats.azurewebsites.net/spfx-spa-samples/samples/your-sample-name" />
```

Pull request validation rejects missing trackers, stale repository prefixes, folder-name mismatches, duplicate trackers, and content placed after the tracker.

Relative README links may point to files anywhere within this repository, including root-level documentation. The gallery converts them to GitHub links and rejects paths that escape the repository.

### Quality, preview availability, and responsible setup

- Do not use em dashes in authored copy, UI strings, documentation, or comments. Use periods,
  commas, colons, parentheses, or plain ASCII hyphens instead. Gallery generation and CI
  enforce this rule; run `npm run validate:writing` from `site` to check it directly.
- Read the [official SPA overview](https://learn.microsoft.com/sharepoint/dev/spfx/single-page-applications/overview).
  Server-side SPA features roll out in early 2027. Do not claim that installing the preview npm
  packages enables the feature in every tenant.
- Use the [agentic SPA creation guidance](./assets/agentic-creation-rules-spa-golden.md) as authoring
  context, not as permission to provision a tenant or copy another sample's identities or data.
- Use current-web context, the user's permissions, and explicit consent for setup writes.
  Never publish tenant credentials, real business data, or personal account screenshots.
- Include meaningful alt text, keyboard navigation, light/dark and responsive checks, and
  tests for the behavior you ship. Keep fixture evidence distinct from installed-tenant proof.
- Packaged UI hosting is included with eligible Microsoft 365 licensing. Do not promise that
  optional APIs, services, or additional host licenses are free.

Validate the gallery before submitting:

```powershell
Set-Location site
npm ci
npm run validate:readme-trackers
npm run validate:writing
npm run generate:indexes
npm run validate:indexes
npm test
npm run check
npm run build
npx playwright install chromium
npm run test:e2e
```

Install the gallery's test browser once before running the browser suite. On Linux, use
`npx playwright install --with-deps chromium` when system dependencies are needed.
The read-only PR workflow repeats the gallery checks and browser/accessibility tests.
It validates canonical repository/download URLs, aligned SPFx metadata/dependencies, unique
thumbnail ordering, local README/reference targets, mandatory production packages, and the
generated catalog/indexes. Fork submissions never run with repository write permissions.
The deployment workflow publishes the static site to GitHub Pages after changes reach `main`
and verifies the live deployment's commit and catalog fingerprint.

## Updating the gallery site

The Astro gallery uses a shared [layout](./site/src/layouts/BaseLayout.astro) for its header navigation. Keep [Community](https://aka.ms/community/home) as the first link in both desktop and mobile menus, with an external-link arrow in the desktop menu.

## Submitting your pull request

- Keep each pull request focused on a single sample or a single logical change.
- Reference any related issue in the pull request description.
- Make sure your branch is up to date with the latest `main` before submitting.
- Fill in the pull request description so reviewers understand what your sample does.

A maintainer will review your contribution, may request changes, and will help finalize details such as the compatibility matrix before merging.

## Updating an existing sample

If you are fixing a bug or improving an existing sample, please:

- Update the **Version history** table in that sample's `README.md`.
- Update the `updateDateTime` value in that sample's `assets/sample.json`.
- Clearly describe what changed in your pull request.

## Reporting issues and suggesting samples

- All sample issues, improvements, demo/documentation feedback and new sample ideas are welcome
  in the [issue forms](https://github.com/pnp/spfx-spa-samples/issues/new/choose). Gallery/tooling
  problems belong here too; you do not need to prove the root cause first.
- Generic SPFx/framework issues and SPA-model requests belong at
  [https://aka.ms/spfx/issues](https://aka.ms/spfx/issues), not in this sample repository.
- Be as specific as possible, including the affected sample name, steps to reproduce, and your environment details.

Thank you for helping the community! You rock ❤️
