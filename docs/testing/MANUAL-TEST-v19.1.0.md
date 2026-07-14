# Manual Testing Guide - v19.1.0 Lean-Core Smoke Test

This guide is the current browser-level smoke test for the v19.1.0 lean-core
release candidate.

## Goal

Confirm that staged Chrome and Firefox desktop packages load correctly and that
retained redirect-first flows work after the schema v5 settings reset.

## Prerequisites

- Node.js 20+
- Firefox desktop and/or Chrome/Chromium
- Access to `old.reddit.com`

## Build The Test Payloads

From the repo root, run:

```bash
npm ci
npm test
npm run lint
npm run format:check
npm run lint:firefox
npm run smoke:prepare
```

The final command rebuilds and verifies both packages sequentially and produces:

- Chrome/Chromium: `build/package/`
- Firefox desktop: `build/package-firefox/`
- Chrome zip: `old-reddit-enhanced.zip`
- Firefox zip: `old-reddit-enhanced-firefox.zip`
- Packet metadata and hashes: `artifacts/manual-smoke/v19.1.0/packet.json`
- Blank result sheets: `chrome-results.md` and `firefox-results.md` in the same
  ignored packet directory

For final release evidence, require `source.dirty` to be `false`. The packet
always records `releaseAuthorized: false`; preparing or completing it does not
authorize tagging, publishing, or store upload.
Packet preparation refuses to overwrite an existing output directory. Preserve
or move earlier evidence first, or pass a new ignored repository-local path with
`npm run smoke:prepare -- --output-dir artifacts/manual-smoke/<unique-name>`.

## Load The Extension Locally

### Firefox Desktop

1. Open `about:debugging#/runtime/this-firefox`
2. Click `Load Temporary Add-on...`
3. Select `build/package-firefox/manifest.json` from this repository checkout
4. Open `about:addons`
5. Open `Old Reddit Enhanced`
6. Confirm Reddit site access is granted for Reddit hosts
7. If permissions are missing, use the popup's `Grant Reddit Access` button or
   re-enable them in Firefox before redirect testing

### Chrome Or Chromium

1. Open `chrome://extensions/`
2. Turn on `Developer mode`
3. Click `Load unpacked`
4. Select `build/package/` from this repository checkout

## Smoke Tests

### 1. Redirect Baseline

1. Visit `https://reddit.com`
2. Confirm it redirects to `https://old.reddit.com`
3. Visit `https://reddit.com/settings`
4. Confirm it stays on new Reddit
5. Visit `https://reddit.com/gallery/abc123`
6. Confirm it redirects to `https://old.reddit.com/comments/abc123`
7. Visit `https://reddit.com/videos/abc123/example-title/`
8. Confirm it redirects to `https://old.reddit.com/comments/abc123/example-title/`

Expected result:

- Redirect rules apply on supported pages
- Allowlisted paths stay on new Reddit
- Gallery and video special cases resolve to old Reddit comments paths

### 2. Popup And Toggle

1. Click the extension icon
2. Confirm the compact popup opens without broken icons or layout overlap
3. Toggle `Redirect` off
4. Visit `https://reddit.com`
5. Confirm redirect is disabled and the toolbar badge shows `OFF`
6. Toggle `Redirect` on
7. Press `Alt+Shift+R`
8. Confirm the browser command also toggles redirect behavior

Expected result:

- Popup loads cleanly
- Redirect state changes apply immediately
- `Alt+Shift+R` remains the only configurable browser command

### 3. Custom Pause

1. Open the popup
2. Enter `30` in the pause minutes field
3. Click `Pause`
4. Confirm the popup shows a countdown
5. Click `Cancel`
6. Reopen the popup and confirm the pause field still shows the last entered
   amount

Expected result:

- Pause accepts a numeric minute value
- Values are remembered after cancellation or expiry
- Temporary pause disables both normal redirects and NSFW-only redirects

### 4. Display Mode

1. Open the popup
2. Click the theme row repeatedly
3. Confirm it cycles `Auto`, `Light`, and `Dark`
4. Open `old.reddit.com` and confirm dark-mode behavior updates

Expected result:

- No dropdown or custom theme UI is present
- Only `auto`, `light`, and `dark` are available

### 5. Tab Switching

1. Open one `old.reddit.com` tab
2. Open one `www.reddit.com` or `reddit.com` tab
3. Open one allowlisted page such as `/settings`
4. Click `Old tabs`
5. Confirm eligible Reddit tabs move to old Reddit
6. Click `New tabs`
7. Confirm old Reddit tabs move back to new Reddit

Expected result:

- Batch actions work
- Allowlisted paths are preserved

### 6. Subreddit Exceptions And NSFW Override

1. Open options
2. Add a test subreddit to the exceptions list
3. Confirm that subreddit stays on new Reddit
4. Enable the NSFW redirect override
5. Test a known NSFW subreddit exception
6. Confirm the NSFW override sends it to old Reddit
7. Disable the override and confirm the exception behavior returns

Expected result:

- Subreddit exceptions still work
- NSFW override can redirect independently when enabled
- No `18+` toolbar badge text is shown for NSFW-only mode

### 7. Basic Filtering And Nag Blocking

1. In options, add a temporary muted subreddit
2. Confirm matching posts are hidden on aggregate feeds
3. Remove the muted subreddit
4. Add a temporary title keyword such as `zzoretest`
5. Confirm matching titles are hidden
6. Remove the temporary keyword
7. Toggle nag blocking off and on

Expected result:

- Basic subreddit and title keyword muting work
- Granular advanced filtering controls are absent
- Nag blocking is controlled by one toggle

### 8. Options Page

1. Open options
2. Confirm removed feature sections are absent
3. Confirm retained sections load without blank panels or broken controls
4. Change one safe setting
5. Reload options and confirm it persists

Expected result:

- Options reflect the lean feature set
- Retained settings persist normally

### 9. Firefox-Specific Permission Recovery

Run this only in Firefox:

1. Revoke Reddit host access in `about:addons`
2. Open the popup
3. Confirm the Reddit access warning appears
4. Click `Grant Reddit Access`
5. Confirm redirects work after permission is restored

Expected result:

- Missing Firefox host access is surfaced clearly
- Permission recovery restores redirect behavior

## Exit Criteria

The release candidate is locally ready when:

- Automated validation is green
- Chrome staged package loads successfully
- Firefox staged package loads successfully
- Redirect, popup, pause, display mode, tab switching, exceptions, filtering,
  nag blocking, options, and Firefox permission recovery smoke tests pass
- No removed feature surface appears in popup/options
