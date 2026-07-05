# 2026-07-05 Maintenance Log

**Status:** Completed
**Scope:** Deep evidence repository health pass and post-run maintenance cleanup
**Version context:** v19.1.0 lean-core release candidate

## Completed

- Ran the v5 deep-evidence repo-health suite and recorded the combined audit in
  `docs/maintenance-audit.md`.
- Fixed MV3 service-worker logger loading in contexts where `window` is not
  available.
- Added regression coverage for windowless logger loading and NSFW controls
  cleanup.
- Cleaned up stale NSFW warning overlays and state classes when controls are
  disabled, hidden, or bypassed by an allowed subreddit.
- Removed stale active constants files left over from removed feature families.
- Archived old v7/v8 manual test checklists and the pre-lean accessibility
  audit as historical documents.
- Updated README, docs index, modules docs, roadmap, changelog, release notes,
  privacy policy, package metadata, and store copy to match the current lean
  scope.

## Verification

- `npm run validate`
- `npm run version:check`
- `npm run lint:fix`
- `npm run format`
- `npm run lint`
- `npm run format:check`
- `npm test`
- `npm audit --omit=dev`
- `npm ls --depth=0`
- `npm run lint:firefox`
- `make`
- `make firefox`
- `make clean`
- `git diff --check`

## Remaining Follow-Ups

- Add Firefox `browser_specific_settings.gecko.data_collection_permissions`
  metadata when the release owner chooses the exact AMO declaration.
- Run the current manual browser smoke test before tagging or store upload.
- Consider a focused retained-UI accessibility pass for the current popup,
  options, and onboarding pages.
- Keep dev-only dependency/tooling upgrades separate from release maintenance.
