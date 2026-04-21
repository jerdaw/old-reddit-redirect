# Manual Testing Guide - v19.1.0 Release Smoke Test

This guide is the current browser-level smoke test for the v19.1.0 release candidate.

## Goal

Confirm that the staged Chrome and Firefox desktop packages load correctly and that the highest-risk user flows still behave as expected before any store publishing.

## Prerequisites

- Node.js 20+
- One local desktop browser:
  - Firefox desktop
  - Chrome or Chromium
- Access to `old.reddit.com`

## Build The Test Payloads

From the repo root, run:

```bash
npm ci
npm test
npm run lint
npm run lint:firefox
npm run package:stage
npm run package:stage:firefox
```

This produces the staged browser payloads used for local testing:

- Chrome/Chromium: `build/package/`
- Firefox desktop: `build/package-firefox/`

## Load The Extension Locally

### Firefox Desktop

1. Open `about:debugging#/runtime/this-firefox`
2. Click `Load Temporary Add-on...`
3. Select `/home/jer/repos/old-reddit-enhanced/build/package-firefox/manifest.json`

### Chrome Or Chromium

1. Open `chrome://extensions/`
2. Turn on `Developer mode`
3. Click `Load unpacked`
4. Select `/home/jer/repos/old-reddit-enhanced/build/package/`

## Smoke Tests

### 1. Redirect Baseline

1. Visit `https://reddit.com`
2. Confirm it redirects to `https://old.reddit.com`
3. Visit `https://reddit.com/settings`
4. Confirm it stays on new Reddit
5. Visit `https://reddit.com/gallery/abc123`
6. Confirm it redirects to `https://old.reddit.com/comments/abc123`
7. Visit a video URL with a slug, for example `https://reddit.com/videos/abc123/example-title/`
8. Confirm it redirects to `https://old.reddit.com/comments/abc123/example-title/`

Expected result:

- Redirect rules apply on supported pages
- Allowlisted paths stay on new Reddit
- Gallery and video special cases resolve to the old Reddit comments path

### 2. Toggle And Badge

1. Press `Alt+Shift+R`
2. Visit `https://reddit.com`
3. Confirm redirect is disabled
4. Check the extension toolbar badge
5. Confirm it shows `OFF`
6. Press `Alt+Shift+R` again
7. Reload `https://reddit.com`
8. Confirm redirect is active again

Expected result:

- Toggle hotkey disables and re-enables redirect behavior
- Badge state matches the current redirect state

### 3. Popup Smoke Test

1. Open several Reddit tabs:
   - one `old.reddit.com` tab
   - one `www.reddit.com` or `reddit.com` tab
   - one allowlisted page such as `/settings`
2. Click the extension icon to open the popup
3. Confirm the popup opens without layout breakage
4. Use `All Tabs → Old`
5. Confirm eligible Reddit tabs move to old Reddit
6. Confirm allowlisted tabs are skipped
7. Use `All Tabs → New`
8. Confirm old Reddit tabs move back to new Reddit

Expected result:

- Popup loads cleanly
- Batch switch actions work
- Allowlisted paths are preserved

### 4. Options Page Smoke Test

1. Open the extension options page
2. Confirm the page loads without blank sections or broken controls
3. Use the sidebar navigation to jump between sections
4. Change one safe preference such as theme or a comment feature toggle
5. Save the change if the UI requires it
6. Reload the options page
7. Confirm the setting persists

Expected result:

- Options page renders correctly
- Sidebar navigation works
- Settings persist after reload

### 5. Content Filtering Smoke Test

1. In options, add one temporary muted keyword such as `zzoretest`
2. Open a subreddit or page where you can find or create a matching title for testing
3. Confirm matching content is filtered according to the feature behavior
4. Remove the temporary muted keyword
5. Reload and confirm the filter is removed

Expected result:

- Keyword filtering updates take effect
- Removing the keyword restores normal behavior

### 6. Comment Page Features

1. Open any `old.reddit.com/comments/...` thread with a reasonable number of comments
2. Confirm comment navigation controls appear
3. Test `Shift+J` and `Shift+K`
4. Confirm the minimap appears on a wide desktop viewport
5. Use the comment search feature if enabled
6. Add and remove a bookmark if bookmarks are enabled

Expected result:

- Comment-only features initialize on thread pages
- Keyboard navigation works
- Minimap renders and responds
- Search and bookmarks behave normally when enabled

### 7. User Tags Smoke Test

1. On a comment or post author name, add a temporary user tag
2. Confirm the tag appears with the expected text and color
3. Edit or remove the tag
4. Reload the page
5. Confirm the latest tag state persists

Expected result:

- Tag dialog opens and closes correctly
- Tag text renders correctly
- Saved tag state persists across reloads

### 8. Firefox Desktop Specific Check

Run this only in Firefox:

1. Open the loaded extension in Firefox
2. Confirm the extension starts without startup errors in `about:debugging`
3. Confirm popup and options page open normally
4. Visit a comments page and confirm comment features still initialize

Expected result:

- No obvious Firefox-only runtime regression
- Core flows match Chrome desktop behavior

## Exit Criteria

The release candidate is locally ready for store preparation when all of the following are true:

- Automated validation is green
- Chrome staged package loads successfully
- Firefox staged package loads successfully
- Redirect, popup, options, and comment-page smoke tests pass
- No browser-specific regression is discovered during manual testing

## Notes

- Prefer loading the staged package directories instead of older historical zip-based manual test flows.
- The release workflow publish toggles are currently disabled on GitHub, so local testing can continue without store credentials.
