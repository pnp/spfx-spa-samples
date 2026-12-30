# Five minutes: a site-aware application without a separate sign-in

**Audience:** Microsoft 365 sponsors, site owners and people new to SPFx.

**Story:** show the smallest useful proof that an application can use the current SharePoint identity and site without making people sign in to a separate application.

This is a tutorial baseline, not a business-process solution. Do not promise task management, approvals, Copilot integration or automatic list creation.

## Starting state

- Use an approved demonstration site and an account permitted to access it. The tenant must support the SPFx 1.25 SPA preview; server-side features roll out in early 2027.
- Follow the [ready-built deployment steps](README.md#try-the-ready-built-package) before presenting. Keep the local server stopped and prepare the [nondebug launch URL](README.md#try-the-ready-built-package) in a fresh browser session.
- Verify that the environment message says **The app is running on SharePoint as a single-page app**. If only local debugging is available, say so and expect the local-environment message instead. Do not describe that as installed-package proof.
- Use a demonstration identity and site. For recordings or public screenshots, use fictional labels and keep browser account details, cookies and tenant administration out of view.

## 0:00-0:50 | Open an application, not an edited page

**Action:** open the prepared `PortableComponent.aspx` URL. Point to the greeting and welcome illustration.

**Say:**

> "This is the completed first-SPA tutorial. SharePoint hosts an application selected by its component ID. We did not create a page, add a web part, or replace this site's homepage."

**Expected:** the welcome view appears. The greeting uses the current account, not a name entered into an application-specific sign-in form.

## 0:50-1:50 | Explain the inherited identity

**Action:** point to **Well done, ...!** and the environment message.

**Say:**

> "The application receives the signed-in user's existing SharePoint context. There is no second account to create here. That does not grant this person access to sites they could not already open."

**Expected:** the displayed name matches the demonstration identity. A deployed run mentions SharePoint; a debug run explicitly mentions the local environment.

## 1:50-2:50 | Show which site the app belongs to

**Action:** point to **Running in the context of this site**, the site title and its link. Open the link in another tab, compare it with the approved test site, then return to the app.

**Say:**

> "The site in this URL supplies the context. The same application design can use the current web rather than hard-coding a tenant address. This welcome sample only displays that context; it does not provision or write business data."

**Expected:** the title and link identify the destination web. Opening the link navigates to the site; it does not install or configure anything.

## 2:50-3:50 | Set the scope honestly

**Action:** show **Welcome to SharePoint Framework!** and the learning links. Open the [official first-SPA tutorial](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/single-page-applications/build-your-first-spa) from the README in a second tab.

**Say:**

> "The wider framework supports several Microsoft 365 experiences. This particular sample implements only a SharePoint single-page application. These links are learning resources, not additional integrations we have shipped."

**Expected:** the audience can find the tutorial that builds this exact welcome view.

## 3:50-5:00 | Close with the next development step

**Action:** return to the app, narrow the browser window, and use **Tab** to move through the site and learning links. Finish on the [technical walkthrough](Tutorial-Baseline-5-Minute-Tech-Demo.md).

**Say:**

> "This is a small, inspectable starting point. The next step is to add an approved business scenario, explicit permissions where needed, and tests for that behavior. Today we proved the application host and context, not a finished workflow."

**Expected:** the illustration fits the available width, text remains readable and links are keyboard reachable. Do not claim physical-device or accessibility certification from this brief check.

## Reset and recovery

- Reload the app to read the current context again. There are no sample lists or business records to reset.
- Close any additional tabs and return to the prepared window size.
- If you used localhost, stop the server with **Ctrl+C** after the rehearsal. Use a fresh private session without debug parameters for a deployed-package check.
- If the app does not load, check tenant preview availability, site access, package availability and the component ID. Do not provision tenant features or broaden permissions during the presentation.

## What this demo proves

The demo shows a rendered SPA and its current-user/current-web context in the environment you actually opened. A neutral [gallery preview](assets/preview.png) is illustrative, and a localhost run is not evidence that an App Catalog deployment works. There are no application-specific data writes or additional host integrations in this baseline.
