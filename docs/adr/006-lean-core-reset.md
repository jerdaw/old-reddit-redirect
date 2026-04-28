# ADR-006: Lean-Core Reset

**Status**: Accepted
**Date**: 2026-04-28
**Owner**: Jeremy Dawson

## Context

Old Reddit Enhanced had grown from a redirect extension into a broad old Reddit
enhancement suite. The expanded scope included comment navigation, reading
memory, user identity tools, advanced filtering, advanced visual presets,
alternative frontends, tracking/referrer controls, custom keyboard shortcuts,
support/reporting flows, and several related settings surfaces.

That breadth increased maintenance cost, settings complexity, test count, and
browser compatibility surface. The product goal is now narrower: keep Reddit
links reliably on old Reddit and retain only a small set of practical controls
around that behavior.

## Decision

Reset the product to a lean core:

- Keep redirect behavior, global toggle, browser command toggle, custom pause
  duration, subreddit exceptions, NSFW redirect override, tab switching, simple
  display mode, basic subreddit/title muting, single-toggle nag blocking,
  simple counters, and optional NSFW post visibility controls.
- Remove comment enhancements, reading/browsing memory, user identity tools,
  custom content-page keyboard shortcuts, alternative frontends,
  tracking/referrer controls, subreddit suggestions, offscreen clipboard flow,
  settings sync, per-tab redirect state, advanced statistics, advanced theming,
  advanced filtering, granular nag controls, and in-extension support/reporting
  flows.
- Bump storage to schema v5 and intentionally reset extension settings to the
  new minimal defaults, preserving only non-setting onboarding state.
- Keep documentation and tests focused on retained behavior.

## Consequences

- The extension has a smaller runtime and settings surface.
- Upgrading to schema v5 is a breaking settings reset.
- Historical feature docs and plans are retained only as archived context.
- Future product work must justify itself against the redirect-first scope.
- Removed feature data is not migrated forward.

## Verification

The lean-core reset is covered by the retained Vitest suite, manifest/rules
validation, staged package checks, and manual Chrome/Firefox smoke testing.
