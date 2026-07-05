# Release Notes Draft

**Target Version**: v19.1.0
**Release Date**: TBD

This draft captures the current unreleased lean-core release candidate that is
ready to be turned into store copy for v19.1.0.

## Highlights

- **Lean-core reset** - Removed broad old Reddit enhancement features and
  refocused the extension on reliable redirection plus a small set of practical
  controls.
- **Simplified popup** - Replaced the old settings-heavy popup with compact
  redirect, NSFW override, custom pause duration, theme, tab switching, options,
  shortcut, and small stats controls.
- **Schema v5 reset** - Upgrading resets extension settings to lean defaults and
  preserves only non-setting onboarding state.
- **Firefox recovery UX** - Popup and options surface missing Reddit site access
  in Firefox and let users re-grant it instead of failing silently.
- **Staged packaging** - Build and Firefox validation run against staged
  extension payloads with package verification checks.

## User-Facing Changes

- Fixed `/videos/<id>/<slug>/` redirects so they land on the correct old Reddit
  comments page.
- Added switch-all-tabs controls in the popup for batch migration between old
  and new Reddit.
- Added an NSFW-only redirect mode so the NSFW override can still send supported
  subreddit pages to old Reddit while the main redirect toggle stays off.
- Added a custom pause duration in the popup, defaulting to 30 minutes and
  remembering the user's last entered value.
- Kept stats as a discrete today/total counter instead of a dashboard.
- Reduced dark mode UI to a simple `auto` / `light` / `dark` cycle.
- Removed comment enhancements, browsing memory, user identity tools, custom
  content-page keyboard shortcuts, alternative frontends, tracking/referrer
  controls, subreddit suggestions, offscreen clipboard helpers, per-tab redirect
  state, settings sync, advanced stats, advanced theming, advanced filtering,
  granular nag controls, and in-extension support/reporting flows.

## Reliability and Maintenance

- Fixed storage race conditions and nested-merge data loss in settings updates.
- Added staged build verification to ensure packaged artifacts include `_locales/` and exclude repo-only files.
- Removed the packaging dependency on system `zip` and `unzip` binaries.
- Updated contributor tooling guidance to a Node 20+ baseline, matching the current test and CI stack.
- Reduced Firefox compatibility lint noise to a notice-only state by replacing the remaining flagged dynamic `innerHTML` renderers.
- Corrected release automation so Chrome and Firefox assets are built and published from their browser-specific packages.
- Added Firefox runtime permission recovery so missing Reddit host access is shown and requestable from the extension UI.
- Fixed MV3 service worker logger loading in contexts without `window`.
- Cleaned up stale NSFW warning overlays and state classes when NSFW visibility controls are disabled or bypassed.
- Updated privacy policy, store copy, and visible redirect-scope wording to match current local storage, permissions, allowlisted paths, and optional direct Reddit NSFW metadata behavior.

## Validation Status

- `npm run lint`
- `npm run format:check`
- `npm test` (200 tests across 22 files)
- `make`
- `make firefox`

## Follow-Up Before Release

- Finalize release timing and tagging.
- Decide whether Chrome and Firefox store publishing should stay disabled for
  this release while retaining desktop build/lint/manual-test support in-repo.
- Add Firefox `data_collection_permissions` metadata if/when AMO requires it.
- Triage remaining dev-only `npm audit` findings that require future tooling upgrades.
