# Old Reddit Enhanced Roadmap

> Active priorities only. Completed plans live in `docs/archive/`.

## Current Product Shape

**Version**: 19.1.0 unreleased
**Status**: Lean-core release candidate
**Architecture**: Manifest V3, static declarative redirect rules, small content module loader
**Storage schema**: v5 lean reset
**Test coverage**: 201 Vitest tests across 22 suites

Old Reddit Enhanced is now focused on reliable old Reddit redirection with a
small set of supporting controls:

- Redirect supported Reddit hosts to `old.reddit.com`.
- Toggle redirects globally with the popup or `Alt+Shift+R`.
- Pause redirects for a remembered custom number of minutes.
- Keep selected subreddit exceptions on new Reddit.
- Optionally force NSFW subreddit exceptions back to old Reddit.
- Switch open Reddit tabs between old and new Reddit.
- Keep simple `auto`, `light`, and `dark` display modes.
- Block common Reddit nags with one toggle.
- Mute subreddits and title keywords.
- Optionally blur or hide NSFW posts.
- Show small today/total redirect counters.

## Recently Completed

The lean-core feature reduction and follow-up maintenance are complete and
archived:

- `docs/adr/006-lean-core-reset.md`
- `docs/archive/2026-04-28-lean-core-feature-reduction-log.md`
- `docs/archive/2026-06-28-autonomous-maintenance-plan.md`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`
- `docs/archive/2026-07-05-maintenance-log.md`

Removed from active product scope:

- Comment experience enhancements.
- Reading and browsing memory.
- User identity tools.
- Custom content-page keyboard shortcuts.
- Alternative frontends.
- Tracking-parameter removal and referrer policy controls.
- Subreddit suggestions.
- Offscreen clipboard flow.
- Settings sync.
- Per-tab redirect state.
- Icon-click behavior customization, badge style preferences, and notifications.
- Advanced statistics, charts, exports, and per-subreddit reporting.
- Advanced theming and layout presets.
- Advanced filtering, user muting, and filter import/export.
- Granular nag-blocking categories.
- In-extension support/reporting flows.

## Active Follow-Up

- Finalize v19.1.0 release timing and tagging.
- Keep Chrome and Firefox desktop staged packages validated before release.
  `npm run smoke:prepare` now handles deterministic local build/check/hash setup;
  the two browser result sheets remain manual release evidence. On 2026-07-13,
  the verified Chrome package loaded in a fresh disposable profile and all four
  canonical redirect-baseline checks passed. The owner accepted that evidence
  for personal use and declined the remaining manual matrix. Treat the
  unchecked Chrome items and Firefox smoke as issue-driven or future-release
  gates; do not present this partial session as complete release evidence or
  repeatedly request it during personal use.
- Add Firefox `browser_specific_settings.gecko.data_collection_permissions`
  metadata if AMO requires it.
- Keep `npm audit --omit=dev` green for production dependency posture.
- Revisit remaining dev-only `npm audit` findings in a tooling-only pass; do
  not run `npm audit fix --force` unattended because the current forced path
  includes a breaking `web-ext@10.4.0` upgrade.
- Keep GitHub Actions usage lean while the project remains on limited free-tier
  CI quota.
- Monitor user feedback after the lean-core reset before adding any new product
  surface.

## Deferred

These are not active commitments. Reconsider only if there is clear user demand
and the feature fits the lean redirect-first scope.

- Additional localization.
- Further accessibility polish for retained UI.
- Privacy hardening that does not require ongoing dashboards or tracking UI.
- Packaging/release automation improvements that reduce manual work without
  increasing CI cost.

## Decision Criteria

New work should satisfy most of these criteria:

1. It improves reliable old Reddit redirection.
2. It has low maintenance cost.
3. It does not turn the extension back into a general old Reddit enhancement
   suite.
4. It can be covered by focused local tests and manual browser smoke checks.
5. It does not require quota-heavy CI or browser automation in routine passes.

## References

- `README.md` - supported feature set.
- `AGENTS.md` - contributor and automation rules.
- `testing-guidelines.md` - local verification scope.
- `roadmap-process.md` - roadmap and archive process.
- `docs/archive/SINK-IT-FEATURE-ANALYSIS.md` - historical competitive analysis.

_Last updated: 2026-07-13_
