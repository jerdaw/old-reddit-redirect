# Release Notes Draft

**Target Version**: v19.1.0
**Release Date**: TBD

This draft captures the current unreleased work that is ready to be turned into store copy for v19.1.0.

## Highlights

- **Switch All Tabs** - Added popup actions to switch open Reddit tabs to old or new Reddit in one click.
- **NSFW subreddit override** - Added an off-by-default setting that can force NSFW communities back to old Reddit, even when they are in the "Keep on New Reddit" list.
- **Audit hardening** - Implemented 20 fixes across security, reliability, performance, and accessibility.
- **Staged packaging** - Build and Firefox validation now run against a staged extension payload, with required locale files and package verification checks.
- **Firefox recovery UX** - Popup and options now surface missing Reddit site access in Firefox and let users re-grant it instead of failing silently.
- **Docs cleanup** - README, roadmap, contributor guidance, and release automation docs now reflect the implemented feature set and current support boundaries.

## User-Facing Changes

- Fixed `/videos/<id>/<slug>/` redirects so they land on the correct old Reddit comments page.
- Improved comment tooling with shipped breadcrumbs, in-thread search, and comment bookmarks now documented as current features.
- Added switch-all-tabs controls in the popup for batch migration between old and new Reddit.
- Added an NSFW-only redirect mode so the NSFW override can still send supported subreddit pages to old Reddit while the main redirect toggle stays off.

## Reliability and Maintenance

- Rebuilt service-worker tab state from persisted session rules after MV3 restarts.
- Fixed storage race conditions and nested-merge data loss in settings updates.
- Reduced unnecessary polling and layout thrashing in comment/feed features.
- Added staged build verification to ensure packaged artifacts include `_locales/` and exclude repo-only files.
- Updated contributor tooling guidance to a Node 20+ baseline, matching the current test and CI stack.
- Reduced Firefox compatibility lint noise to a notice-only state by replacing the remaining flagged dynamic `innerHTML` renderers.
- Corrected release automation so Chrome and Firefox assets are built and published from their browser-specific packages.
- Added Firefox runtime permission recovery so missing Reddit host access is shown and requestable from the extension UI.

## Validation Status

- `npm run lint`
- `npm run format:check`
- `npm test` (948 tests across 40 suites)
- `make`
- `make firefox`

## Follow-Up Before Release

- Finalize store copy.
- Decide whether Chrome and Firefox store publishing should stay disabled for this release while retaining desktop build/lint/manual-test support in-repo.
- Add Firefox `data_collection_permissions` metadata if/when AMO requires it.
- Triage remaining dev-only `npm audit` findings that require future tooling upgrades.
