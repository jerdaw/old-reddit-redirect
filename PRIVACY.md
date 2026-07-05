# Privacy Policy

**Last updated:** July 2026

## Overview

Old Reddit Enhanced is a browser extension that automatically redirects supported Reddit URLs to old.reddit.com. This privacy policy explains what data the extension collects and how it is used.

## Data Collection

**Old Reddit Enhanced does not collect or sell personal data.**

Specifically, the extension:

- Does **not** collect personal information
- Does **not** collect browsing history
- Does **not** track which Reddit pages you visit
- Does **not** use analytics or telemetry
- Does **not** send data to any extension-operated server
- Does **not** integrate with analytics, advertising, or tracking services

## How the Extension Works

The extension operates entirely within your browser using the declarativeNetRequest API. When you navigate to a supported Reddit URL that is not allowlisted for new Reddit, the browser automatically redirects it to old.reddit.com before the page loads. This happens locally in your browser without any data leaving your device.

If the optional NSFW subreddit redirect feature is enabled, the extension may
request Reddit's public subreddit metadata endpoint for the subreddit page you
are visiting to determine whether Reddit marks that subreddit as over 18. Those
requests go directly from your browser to Reddit and are not sent to any
extension-operated service.

## Permissions Explained

The extension requests the following permissions:

- **declarativeNetRequestWithHostAccess**: Required to redirect Reddit URLs to old.reddit.com
- **contextMenus**: Used to add right-click menu options for opening links in old/new Reddit
- **storage**: Used to save local extension settings and counters
- **tabs**: Used for popup actions that switch open Reddit tabs between old and new Reddit
- **webNavigation**: Used to update local redirect counters after old Reddit pages load
- **alarms**: Used to restore redirects after a temporary pause expires
- **Host permissions for Reddit domains**: Required for the redirect rules to function

## Local Storage

The extension stores settings and lightweight counters locally in your browser.
This may include redirect enabled/disabled state, temporary pause settings,
subreddit exceptions and mutes, title keyword mutes, display mode, nag blocking
state, NSFW controls, NSFW subreddit redirect state, and redirect counters. This
data:

- Never leaves your device
- Is not synced to any external service
- Can be cleared by removing the extension

## Third-Party Services

This extension does not integrate with analytics, advertising, telemetry, or
extension-operated backend services. Browser requests to Reddit may occur as
part of normal Reddit browsing, redirect handling, and the optional NSFW
subreddit metadata check described above.

## Changes to This Policy

If we make changes to this privacy policy, we will update the "Last updated" date at the top of this document.

## Contact

If you have questions about this privacy policy, please open an issue on the [GitHub repository](https://github.com/jerdaw/old-reddit-enhanced).

## Open Source

This extension is open source. You can review the complete source code to verify these privacy claims at: https://github.com/jerdaw/old-reddit-enhanced
