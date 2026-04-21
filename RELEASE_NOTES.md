# Release Notes Draft

**Target Version**: v19.1.0
**Release Date**: TBD

This draft captures the current unreleased work that is ready to be turned into store copy for v19.1.0.

## Highlights

- **Switch All Tabs** - Added popup actions to switch open Reddit tabs to old or new Reddit in one click.
- **Audit hardening** - Implemented 20 fixes across security, reliability, performance, and accessibility.
- **Staged packaging** - Build and Firefox validation now run against a staged extension payload, with required locale files and package verification checks.
- **Docs cleanup** - README, roadmap, contributor guidance, and release automation docs now reflect the implemented feature set and current support boundaries.

## User-Facing Changes

- Fixed `/videos/<id>/<slug>/` redirects so they land on the correct old Reddit comments page.
- Improved comment tooling with shipped breadcrumbs, in-thread search, and comment bookmarks now documented as current features.
- Added switch-all-tabs controls in the popup for batch migration between old and new Reddit.

## Reliability and Maintenance

- Rebuilt service-worker tab state from persisted session rules after MV3 restarts.
- Fixed storage race conditions and nested-merge data loss in settings updates.
- Reduced unnecessary polling and layout thrashing in comment/feed features.
- Added staged build verification to ensure packaged artifacts include `_locales/` and exclude repo-only files.
- Updated contributor tooling guidance to a Node 20+ baseline, matching the current test and CI stack.
- Reduced Firefox compatibility lint noise to a notice-only state by replacing the remaining flagged dynamic `innerHTML` renderers.
- Corrected release automation so Chrome and Firefox assets are built and published from their browser-specific packages.

## Validation Status

- `npm run lint`
- `npm run format:check`
- `npm test` (925 tests across 37 suites)
- `make`
- `make firefox`

## Follow-Up Before Release

- Finalize store copy.
- Keep Firefox store publishing disabled for this release while retaining Firefox desktop build/lint support in-repo.
- Triage remaining dev-only `npm audit` findings that require future tooling upgrades.
