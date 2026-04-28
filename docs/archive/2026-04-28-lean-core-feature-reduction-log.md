# Lean-Core Feature Reduction Log

**Status**: Completed
**Owner**: Jeremy Dawson
**Started**: 2026-04-28
**Completed**: 2026-04-28

## Summary

The lean-core reduction plan has been fully implemented. Old Reddit Enhanced is
now focused on reliable old Reddit redirection with a small group of supporting
controls. Storage schema v5 resets settings to lean defaults and preserves only
non-setting onboarding state.

## Completed

- Removed the comment experience feature family.
- Removed reading and browsing memory.
- Removed user identity tools, including user tags and user muting.
- Removed custom content-page keyboard shortcuts.
- Removed alternative frontends.
- Removed tracking-parameter cleanup and referrer-policy controls.
- Removed subreddit suggestions.
- Removed the offscreen clipboard flow.
- Simplified statistics to today, total, date, and last redirect.
- Simplified display mode to `auto`, `light`, and `dark`.
- Simplified content filtering to muted subreddits and title keywords.
- Simplified nag blocking to one toggle and one maintained selector set.
- Simplified support to external links only.
- Simplified context menus to retained core actions.
- Replaced fixed temporary disable with a remembered custom pause duration.
- Removed per-tab redirect state, icon-click behavior customization, badge style
  preferences, notifications, and settings sync.
- Reworked popup UI into a compact lean-core control surface.
- Deleted tests for removed features and updated retained tests.

## Documentation Updated

- `README.md`
- `CHANGELOG.md`
- `RELEASE_NOTES.md`
- `ROADMAP.md`
- `AGENTS.md`
- `modules/README.md`
- `docs/README.md`
- `docs/testing/MANUAL-TEST-v19.1.0.md`
- `docs/adr/006-lean-core-reset.md`

## Remaining Work

- Finalize v19.1.0 release timing, tagging, and store copy.
- Add Firefox AMO data-collection metadata only if required.
- Revisit dev-only audit findings in a separate tooling pass.
- Monitor user feedback before adding any new product surface.

## Verification

- `npm run lint`
- `npm run format:check`
- `npm run validate`
- `npm test`
- `npm run lint:firefox`
- `make`
- `make firefox`
