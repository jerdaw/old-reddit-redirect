# Autonomous Overnight Work Plan

This is a repo-specific queue for a long unattended maintenance run. It is an
active temporary planning artifact and should move to `docs/archive/` only after
the work is completed and summarized.

## Chosen Path

Path: `CODEX_NIGHTLY_PLAN.md`

Why this fits:

- `docs/README.md` says temporary implementation plans should live in the
  project root while active.
- `.gitignore` ignores generic `IMPLEMENTATION-PLAN*.md` and similar planning
  names, so this specific filename stays reviewable.
- The path is outside protected, generated, dependency, secret, and vendor
  locations.

## Repo Facts

Stack and runtime:

- Browser extension for Chrome and Firefox desktop.
- Manifest V3 with `declarativeNetRequest`.
- Native JavaScript, classic extension scripts, and native ES modules for old
  Reddit content modules.
- Node.js engine requirement: `>=20.0.0`.
- CI uses Node 20 on Ubuntu.
- Local discovery environment used WSL Ubuntu with Node `v24.17.0` and npm
  `11.13.0`.

Major components:

- `manifest.json`: base extension manifest.
- `rules.json`: static redirect and allow rules.
- `src/core/background.js`: service worker, redirect toggle, badge, context
  menus, temporary pause, tab switching, NSFW redirect routing.
- `src/core/storage*.js`: schema v5 lean storage defaults, operations,
  migration, import, and export.
- `src/core/reddit-permissions.js`: Firefox host-permission helper.
- `src/content/content-script.js`: old Reddit content entry point.
- `src/content/nsfw-redirect-detector.js`: new Reddit NSFW override detector.
- `modules/loader.js`: retained content module orchestrator.
- `modules/core/`: dark mode, nag blocking, content filtering.
- `modules/optional/nsfw-controls.js`: optional NSFW visibility controls.
- `src/pages/popup/`: popup UI.
- `src/pages/options/`: options UI.
- `tests/`: Vitest suite, currently 203 tests across 16 suites before any new
  work.
- `scripts/`: package build/check and version sync scripts.

Important project rules:

- Only human contributors may be credited. Do not add non-human attribution to
  commits, docs, comments, release notes, or trailers.
- `CLAUDE.md` and `GEMINI.md` must remain relative symlinks to `AGENTS.md`.
- Keep work inside the lean-core product scope.
- Do not reintroduce removed feature families without explicit product
  direction.
- Run `npm run lint:fix && npm run format` before committing.
- Do not run Playwright locally in routine maintenance passes.
- Keep GitHub Actions usage lean.
- Avoid changing public behavior unless the intended behavior and validation are
  explicit.

Discovered commands:

- Install: `npm ci`
- Development server: `npm run dev`, `make run`
- JSON validation: `npm run validate`
- Tests: `npm test`
- Lint: `npm run lint`, `npm run lint:fix`
- Formatting: `npm run format:check`, `npm run format`
- Version sync: `npm run version:check`, `npm run version:sync`
- Firefox extension lint: `npm run lint:firefox`
- Stage packages: `npm run package:stage`,
  `npm run package:stage:firefox`
- Package checks: `npm run package:check`,
  `npm run package:check:firefox`
- Build packages: `make`, `make firefox`
- Production dependency audit: `npm audit --omit=dev`
- Full dev audit: `npm audit --audit-level=moderate`

Security notes:

- `npm audit --omit=dev` passes with 0 vulnerabilities.
- Full `npm audit --audit-level=moderate` fails on dev tooling. Several fixes
  are available through `npm audit fix`, while the `web-ext` path requires
  `npm audit fix --force` and would install `web-ext@10.4.0`, a breaking
  upgrade. Do not force that overnight.

## Baseline State

Branch and working tree:

- Branch: `master`
- Upstream: `origin/master`
- Recent commit: `d5f337f Refocus extension on lean core`
- `git status --short --branch --ignored=no` before writing this artifact:
  clean
- `git` from the Windows UNC path failed with a dubious-ownership warning.
  Running git through WSL at `/home/jer/repos/old-reddit-enhanced` worked.
- `CLAUDE.md -> AGENTS.md` and `GEMINI.md -> AGENTS.md` are relative symlinks.
- Applicable instruction files discovered: repo-root `AGENTS.md` only. No
  `AGENTS.md` or `AGENTS.override.md` was found in `/home/jer` or
  `/home/jer/repos`.

Relevant environment assumptions:

- WSL Ubuntu has Node `v24.17.0`, npm `11.13.0`, and `make`.
- WSL Ubuntu does not have system `zip` or `unzip` on `PATH`.
- `node_modules/` was absent at discovery time.
- `npm ci` was run from the lockfile and created ignored dependency files only.
- `npm run lint:firefox` created ignored staged package files under `build/`.

Commands run before source changes:

- `npm ci`: PASS. Installed 434 packages. Reported 15 dev-tooling audit
  vulnerabilities.
- `npm run validate`: PASS.
- `npm run lint`: PASS.
- `npm run format:check`: PASS.
- `npm run version:check`: PASS. Versions are in sync at `19.1.0`.
- `npm audit --omit=dev`: PASS. Found 0 production vulnerabilities.
- `npm audit --audit-level=moderate`: FAIL. Dev-tooling vulnerabilities in
  `ajv`, `brace-expansion`, `fast-uri`, `flatted`, `js-yaml`, `node-forge`,
  `shell-quote`, `tmp`, `undici`, `uuid`, and `vite`.
- `npm run lint:firefox`: PASS with 0 errors and 0 warnings. One notice:
  `MISSING_DATA_COLLECTION_PERMISSIONS`; AMO says
  `browser_specific_settings.gecko.data_collection_permissions` will be
  required in the future.
- `npm test`: FAIL. 202 of 203 tests passed. The failing test is
  `tests/package-scripts.test.js` > `builds a zip and verifies the packaged
contents`. Exact blocker: `Failed to build package: spawnSync zip ENOENT`.

Commands intentionally not run:

- `make` and `make firefox` were not run because system `zip` is absent and the
  same blocker is already proven by `npm test`.
- Playwright/browser end-to-end checks were not run per project instructions.
- `npm audit fix` and `npm audit fix --force` were not run because dependency
  changes require a separate, reviewable decision.

## Candidate Work Inventory

### ORE-001 - Remove Packaging Dependence On System Zip Tools

Objective: Make local package tests and builds work in environments that lack
system `zip` and `unzip`, without weakening package-content checks.

Likely files/areas:

- `scripts/build-package.js`
- `scripts/check-package.js`
- `tests/package-scripts.test.js`
- `Makefile`
- `CONTRIBUTING.md` or `testing-guidelines.md` if setup docs need updating

Risk level: Medium. This touches release tooling, not extension runtime.

Acceptance criteria:

- `npm test` passes in the current WSL environment where `command -v zip` and
  `command -v unzip` return no executable.
- Package checks still verify required files and forbidden files inside the zip.
- `make` and `make firefox` create expected archives.
- No new major dependency is added.

Validation commands:

- `npm test`
- `npm run package:stage`
- `npm run package:stage:firefox`
- `make`
- `make firefox`
- `npm run lint`
- `npm run format:check`

Rollback plan:

- Revert edits to packaging scripts, package tests, docs, and `Makefile`.
- Remove generated `build/` output and zip files if present.

Blocker if not safe:

- If the only workable fix requires a new major dependency or a release package
  format change, stop and document the blocker instead of proceeding.

### ORE-002 - Fix Firefox Permission Helper Wiring

Objective: Make popup and options permission notices and grant buttons call the
actual `RedditPermissions` helper API.

Likely files/areas:

- `src/core/reddit-permissions.js`
- `src/pages/popup/popup.js`
- `src/pages/options/options.js`
- `tests/reddit-permissions.test.js`
- New focused popup/options DOM tests if needed

Risk level: Low.

Acceptance criteria:

- Popup and options no longer reference undefined helper methods.
- Permission notice visibility is driven by `hasRequiredAccess()`.
- Grant buttons call `requestRequiredAccess()`.
- Existing fail-open behavior remains covered.

Validation commands:

- `npx vitest run tests/reddit-permissions.test.js`
- `npx vitest run tests/popup-path.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert permission helper, popup/options, and tests.

Blocker if not safe:

- If Firefox's current permission UX requires a product copy or workflow
  decision, stop after adding a failing regression test and document the issue.

### ORE-003 - Add Content-Script Refresh Message Handling

Objective: Make retained content modules respond to messages already sent by
popup, options, and background code.

Likely files/areas:

- `modules/loader.js`
- `modules/core/dark-mode.js`
- `modules/core/content-filtering.js`
- `modules/core/nag-blocking.js`
- `modules/optional/nsfw-controls.js`
- `src/pages/options/options.js`
- `tests/modules.test.js`

Risk level: Medium.

Acceptance criteria:

- `REFRESH_DARK_MODE` reapplies dark mode on open old Reddit tabs.
- `REFRESH_SUBREDDIT_MUTING` reapplies subreddit muting.
- Options changes for nag blocking, keyword filtering, and NSFW controls either
  notify content scripts or have documented reload-only behavior in tests.
- Unknown messages are ignored without throwing.

Validation commands:

- `npx vitest run tests/modules.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert loader/module message-listener edits and related tests.

Blocker if not safe:

- If adding live refresh semantics creates ambiguous user-visible behavior, keep
  the work to tests that document current behavior and stop.

### ORE-004 - Replace Placeholder Module Tests With Real Assertions

Objective: Replace inert placeholder tests in `tests/modules.test.js` with
implementation-backed assertions.

Likely files/areas:

- `tests/modules.test.js`
- `modules/loader.js`
- `eslint.config.js`
- `Makefile`

Risk level: Low.

Acceptance criteria:

- No `expect(true).toBe(true)` placeholders remain in `tests/modules.test.js`.
- The module loader, build inclusion, and ESLint module handling are asserted
  against actual files or behavior.
- Test names no longer mention stale migration phases where they do not apply.

Validation commands:

- `npx vitest run tests/modules.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert `tests/modules.test.js`.

Blocker if not safe:

- None expected.

### ORE-005 - Retarget Stale Statistics Tests To Lean Counters

Objective: Replace stale advanced-statistics test helpers with tests for the
current lean counter behavior.

Likely files/areas:

- `tests/stats.test.js`
- `src/core/storage.js`
- `src/core/storage-schema.js`

Risk level: Low.

Acceptance criteria:

- `tests/stats.test.js` covers `todayRedirects`, `totalRedirects`,
  `todayDate`, `lastRedirect`, day rollover, and clear behavior.
- The file no longer asserts removed weekly charts, trends, or per-subreddit
  reporting behavior.
- No tests are skipped or weakened; stale tests are replaced with current-scope
  assertions.

Validation commands:

- `npx vitest run tests/stats.test.js tests/storage.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert `tests/stats.test.js`.

Blocker if not safe:

- If current storage APIs are hard to exercise without broad harness changes,
  stop after documenting the gap.

### ORE-006 - Exercise Real Tab-Switching Runtime Logic

Objective: Test tab switching through the real background message handler
instead of duplicating transform helpers in the test file.

Likely files/areas:

- `tests/switch-tabs.test.js`
- `src/core/background.js`

Risk level: Medium.

Acceptance criteria:

- Tests load `background.js` with Chrome API mocks.
- `SWITCH_ALL_TABS_OLD` transforms supported hosts to `old.reddit.com`.
- Gallery URLs become `/comments/...`.
- Allowlisted paths are skipped.
- `SWITCH_ALL_TABS_NEW` transforms `old.reddit.com` to `www.reddit.com`.
- Invalid tab URLs are skipped without throwing.

Validation commands:

- `npx vitest run tests/switch-tabs.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert `tests/switch-tabs.test.js` and any required harness helpers.

Blocker if not safe:

- If background test isolation becomes brittle, keep a focused pure helper
  extraction only if it does not alter runtime behavior.

### ORE-007 - Add Dynamic Subreddit Rule Regression Coverage

Objective: Cover dynamic allow rules generated for subreddit exceptions.

Likely files/areas:

- `src/core/background.js`
- `tests/background.test.js`

Risk level: Medium.

Acceptance criteria:

- Tests verify existing dynamic rules at or above ID `1000` are removed before
  new rules are added.
- Whitelist entries are normalized through storage before rules are generated.
- Regex filters escape subreddit names safely.
- Empty whitelist removes old dynamic rules and adds none.

Validation commands:

- `npx vitest run tests/background.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert background tests and any helper extraction.

Blocker if not safe:

- If testing requires exposing too many internals, stop and document a smaller
  harness improvement.

### ORE-008 - Add Content Filtering Implementation Tests

Objective: Cover current subreddit and keyword muting behavior by importing the
real module.

Likely files/areas:

- `modules/core/content-filtering.js`
- `tests/modules.test.js` or a new focused `tests/content-filtering.test.js`

Risk level: Low.

Acceptance criteria:

- Subreddit muting hides `.thing[data-subreddit]` entries case-insensitively.
- Keyword muting hides `.thing.link` or `.thing[data-url]` entries by title.
- Case-sensitive matching is covered.
- Empty lists do not hide posts.
- Existing muted classes and display state are handled intentionally on refresh.

Validation commands:

- `npx vitest run tests/modules.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert added content filtering tests and any narrowly scoped fix they require.

Blocker if not safe:

- If cleanup behavior needs a product decision, write the test as current
  behavior documentation and do not change runtime behavior.

### ORE-009 - Add Dark Mode Refresh And Cleanup Tests

Objective: Cover dark mode's actual `auto`, `light`, and `dark` behavior,
including media-query listener cleanup.

Likely files/areas:

- `modules/core/dark-mode.js`
- `tests/modules.test.js` or a new focused `tests/dark-mode.test.js`

Risk level: Low.

Acceptance criteria:

- Invalid stored mode falls back to `auto`.
- `light` removes dark classes.
- `dark` adds dark classes.
- `auto` follows `matchMedia`.
- Cleanup removes the media-query change listener.

Validation commands:

- `npx vitest run tests/modules.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert dark mode tests and any narrowly scoped fix they require.

Blocker if not safe:

- None expected.

### ORE-010 - Add Nag Blocking Implementation Tests

Objective: Cover single-toggle nag blocking with real selectors and DOM state.

Likely files/areas:

- `modules/core/nag-blocking.js`
- `tests/modules.test.js` or a new focused `tests/nag-blocking.test.js`

Risk level: Low.

Acceptance criteria:

- Enabled config adds `orr-block-nags` to the body.
- Matching nag elements receive `orr-nag` and are hidden.
- Disabled config removes or avoids applying nag-blocking state.
- Invalid selectors do not break initialization.

Validation commands:

- `npx vitest run tests/modules.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert nag blocking tests and any narrowly scoped fix they require.

Blocker if not safe:

- If selector changes imply product scope beyond one maintained selector set,
  stop and document the issue.

### ORE-011 - Exercise Real NSFW Controls Module

Objective: Replace duplicated NSFW control logic tests with implementation-backed
coverage.

Likely files/areas:

- `modules/optional/nsfw-controls.js`
- `tests/nsfw-controls.test.js`

Risk level: Low.

Acceptance criteria:

- Tests import `applyNsfwControls()`.
- `show`, `blur`, and `hide` modes affect DOM classes and display as intended.
- Allowed subreddit behavior is covered for current page and per-post data.
- Warning overlay creation and reveal click behavior are covered with fake
  timers.
- No tests are skipped or weakened.

Validation commands:

- `npx vitest run tests/nsfw-controls.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert `tests/nsfw-controls.test.js` and any focused runtime fix.

Blocker if not safe:

- If current behavior is ambiguous, add tests for documented current behavior
  only.

### ORE-012 - Normalize NSFW Controls Storage

Objective: Sanitize NSFW controls values at the storage boundary.

Likely files/areas:

- `src/core/storage.js`
- `src/core/storage-schema.js`
- `tests/storage.test.js`
- `tests/nsfw-controls.test.js`

Risk level: Medium. This is a small user-visible validation tightening.

Acceptance criteria:

- `visibility` is limited to `show`, `blur`, and `hide`.
- `blurIntensity` is numeric and clamped to the supported range.
- `allowedSubreddits` are normalized, deduplicated, sorted, and capped at 100.
- Boolean options are stored as booleans.
- Existing valid settings round-trip unchanged.

Validation commands:

- `npx vitest run tests/storage.test.js tests/nsfw-controls.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert storage normalization edits and tests.

Blocker if not safe:

- If clamping ranges are not clear enough from current UI/tests, limit work to
  tests documenting the current storage behavior.

### ORE-013 - Tighten Import Validation For Retained Settings

Objective: Validate all retained import fields, not just selected arrays and
the NSFW redirect flag.

Likely files/areas:

- `src/core/storage-migration.js`
- `tests/storage.test.js`
- `tests/storage-migration.test.js`

Risk level: Low.

Acceptance criteria:

- `darkMode.enabled` accepts only `auto`, `light`, and `dark`.
- `nagBlocking.enabled`, `contentFiltering.caseSensitive`, and NSFW controls
  booleans reject non-boolean values when present.
- `nsfwControls.visibility` accepts only `show`, `blur`, and `hide`.
- Oversized NSFW allowlists are rejected.
- Existing valid export/import tests still pass.

Validation commands:

- `npx vitest run tests/storage.test.js tests/storage-migration.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert validation edits and tests.

Blocker if not safe:

- None expected.

### ORE-014 - Add Popup DOM Interaction Tests

Objective: Cover retained popup controls with a JSDOM harness.

Likely files/areas:

- `src/pages/popup/popup.html`
- `src/pages/popup/popup.js`
- New `tests/popup.test.js` or expanded `tests/popup-path.test.js`

Risk level: Low.

Acceptance criteria:

- Main redirect toggle stores the new enabled state and sends badge/rules
  update messages.
- Custom pause clamps minutes to 1 through 1440 and sends milliseconds.
- Dark mode cycles `auto -> light -> dark -> auto`.
- Switch buttons send the correct tab-switch messages.
- Permission grant button calls the actual helper API.

Validation commands:

- `npx vitest run tests/popup-path.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert popup tests and any focused popup fix.

Blocker if not safe:

- If the popup IIFE is too hard to isolate cleanly, first add a minimal harness
  helper without changing runtime behavior.

### ORE-015 - Add Options DOM Interaction Tests

Objective: Cover retained options controls with a JSDOM harness.

Likely files/areas:

- `src/pages/options/options.html`
- `src/pages/options/options.js`
- New `tests/options.test.js`

Risk level: Low.

Acceptance criteria:

- Subreddit exceptions normalize `/r/Name` to `name` and send
  `UPDATE_SUBREDDIT_RULES`.
- Muted subreddits normalize and persist.
- Muted keywords persist and preserve intended case-sensitive behavior.
- Removing pills updates storage.
- Nag blocking and NSFW controls persist retained settings.
- Permission grant button calls the actual helper API.

Validation commands:

- `npx vitest run tests/options.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert options tests and any focused options fix.

Blocker if not safe:

- If test harness setup becomes broad, stop after adding focused tests for the
  bug being fixed.

### ORE-016 - Add Redirect Rule And Manifest Parity Tests

Objective: Strengthen static rule coverage without changing redirect behavior.

Likely files/areas:

- `rules.json`
- `manifest.json`
- `tests/rules.test.js`
- `tests/patterns.test.js`

Risk level: Low.

Acceptance criteria:

- Every Reddit host referenced by redirect rules is present in
  `host_permissions` when needed.
- Allowlist rule priorities remain higher than redirect priorities.
- Special gallery/video redirects keep priority 2.
- Rule IDs remain in documented ranges.
- `sh.reddit.com`, `chat.reddit.com`, and `mod.reddit.com` allow behavior is
  covered.

Validation commands:

- `npx vitest run tests/rules.test.js tests/patterns.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert rule/manifest tests and any narrowly scoped rules fix.

Blocker if not safe:

- If a rule behavior change would be needed, stop and document it as a product
  decision unless the expected behavior is already stated in `AGENTS.md`.

### ORE-017 - Add NSFW Redirect Detector SPA Regression Tests

Objective: Cover duplicate suppression and SPA navigation hooks in the detector.

Likely files/areas:

- `src/content/nsfw-redirect-detector.js`
- `tests/nsfw-redirect.test.js`

Risk level: Low.

Acceptance criteria:

- Duplicate checks for the same normalized URL send only one runtime message.
- `pushState`, `replaceState`, `popstate`, and `pageshow` rerun checks.
- Old Reddit and non-subreddit URLs are ignored.
- Invalid URLs do not throw.

Validation commands:

- `npx vitest run tests/nsfw-redirect.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert detector tests and any focused detector fix.

Blocker if not safe:

- None expected.

### ORE-018 - Add Firefox Staged Manifest Tests

Objective: Extend package-script tests for Firefox staging and future AMO
metadata handling without publishing anything.

Likely files/areas:

- `scripts/build-package.js`
- `tests/package-scripts.test.js`
- `manifest.json`

Risk level: Low to Medium.

Acceptance criteria:

- Firefox stage output uses script-based background loading.
- Firefox stage output omits Chrome-only permissions.
- Firefox stage output omits `gecko_android`.
- If data-collection metadata is added, tests assert the exact manifest shape.

Validation commands:

- `npx vitest run tests/package-scripts.test.js`
- `npm run lint:firefox`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert package tests and any staged-manifest edits.

Blocker if not safe:

- Adding AMO data-collection metadata is blocked unless the expected declaration
  is clear and reviewable.

### ORE-019 - Add Local Node Version Guidance

Objective: Reduce local/CI drift by documenting or encoding Node 20 usage.

Likely files/areas:

- `.nvmrc` or `.node-version`
- `README.md`
- `CONTRIBUTING.md`
- `AGENTS.md`

Risk level: Low.

Acceptance criteria:

- Local setup docs point contributors to Node 20+ and CI's Node 20 baseline.
- No package dependency changes are made.
- Existing commands still pass.

Validation commands:

- `npm run format:check`
- `npm run lint`

Rollback plan:

- Revert docs/version-file changes.

Blocker if not safe:

- If adding a version file conflicts with an unstated project preference, keep
  the change to documentation only.

### ORE-020 - Document Dev Audit Follow-Up Without Force Upgrades

Objective: Capture the current dev-tooling audit state and safe next steps
without applying breaking upgrades overnight.

Likely files/areas:

- `ROADMAP.md`
- `testing-guidelines.md`
- New or existing maintenance notes if a pass completes

Risk level: Low.

Acceptance criteria:

- The note distinguishes production audit status from dev-tooling audit status.
- The note explicitly says not to use `npm audit fix --force` unattended.
- It lists the `web-ext@10.4.0` breaking-upgrade path as a manual review item.
- No dependency files are changed.

Validation commands:

- `npm run format:check`

Rollback plan:

- Revert documentation-only changes.

Blocker if not safe:

- If roadmap churn is undesirable before release, leave this as a finding in the
  final run summary only.

### ORE-021 - Add Context Menu Runtime Tests

Objective: Cover retained context menu actions through the background listener.

Likely files/areas:

- `src/core/background.js`
- `tests/background.test.js`

Risk level: Medium.

Acceptance criteria:

- `open-old-reddit` opens the old Reddit URL.
- `whitelist-subreddit` normalizes and stores a subreddit exception.
- `mute-subreddit` stores a muted subreddit and sends content refresh messages
  to old Reddit tabs.
- Invalid link URLs are ignored.

Validation commands:

- `npx vitest run tests/background.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert background tests and any harness helpers.

Blocker if not safe:

- If event-listener capture requires broad background refactoring, stop and
  document the coverage gap.

### ORE-022 - Add Import/Export Round-Trip Tests For Lean Settings

Objective: Ensure exported retained settings can be imported back through the
lean setter APIs.

Likely files/areas:

- `src/core/storage.js`
- `src/core/storage-migration.js`
- `tests/storage.test.js`

Risk level: Low.

Acceptance criteria:

- Export includes retained settings only.
- Export excludes counters and removed feature families.
- Import calls all retained setters, including NSFW controls.
- Invalid import data leaves storage unchanged.

Validation commands:

- `npx vitest run tests/storage.test.js tests/storage-migration.test.js`
- `npm test`
- `npm run lint`

Rollback plan:

- Revert storage tests and any focused migration fix.

Blocker if not safe:

- None expected.

## Safe Overnight Work Queue

All queued items must remain reviewable, reversible, and testable without
credentials, production access, deployment, destructive operations, data
migrations, major dependency changes, broad rewrites, or ambiguous product
decisions.

### A. Core Queue

Do these first, in order:

1. ORE-001 - Remove Packaging Dependence On System Zip Tools
2. ORE-002 - Fix Firefox Permission Helper Wiring
3. ORE-004 - Replace Placeholder Module Tests With Real Assertions
4. ORE-005 - Retarget Stale Statistics Tests To Lean Counters
5. ORE-006 - Exercise Real Tab-Switching Runtime Logic
6. ORE-014 - Add Popup DOM Interaction Tests
7. ORE-015 - Add Options DOM Interaction Tests
8. ORE-003 - Add Content-Script Refresh Message Handling

Core queue rationale:

- ORE-001 clears the current baseline blocker so full test validation can pass
  in this environment.
- ORE-002 fixes a concrete retained Firefox support bug discovered in current
  code.
- ORE-004 and ORE-005 remove stale/inert tests without deleting coverage.
- ORE-006, ORE-014, and ORE-015 improve confidence around core user workflows.
- ORE-003 connects existing UI/background messages to retained content modules.

### B. Extension Queue

Continue here after the Core Queue passes:

1. ORE-008 - Add Content Filtering Implementation Tests
2. ORE-009 - Add Dark Mode Refresh And Cleanup Tests
3. ORE-010 - Add Nag Blocking Implementation Tests
4. ORE-011 - Exercise Real NSFW Controls Module
5. ORE-013 - Tighten Import Validation For Retained Settings
6. ORE-022 - Add Import/Export Round-Trip Tests For Lean Settings
7. ORE-016 - Add Redirect Rule And Manifest Parity Tests
8. ORE-017 - Add NSFW Redirect Detector SPA Regression Tests
9. ORE-007 - Add Dynamic Subreddit Rule Regression Coverage
10. ORE-021 - Add Context Menu Runtime Tests
11. ORE-012 - Normalize NSFW Controls Storage
12. ORE-018 - Add Firefox Staged Manifest Tests
13. ORE-019 - Add Local Node Version Guidance
14. ORE-020 - Document Dev Audit Follow-Up Without Force Upgrades

Extension queue rationale:

- These items share Vitest, ESLint, Prettier, and package validation commands.
- Most are test-first or test-only improvements around retained lean behavior.
- ORE-012 is intentionally later because it tightens user-setting normalization.
- ORE-020 remains documentation-only and must not change dependencies.

## Do Not Do Overnight

Do not do these during an unattended run:

- Do not run `npm audit fix --force`.
- Do not upgrade `web-ext` across a breaking major path without human review.
- Do not add new major dependencies.
- Do not publish to Chrome Web Store, AMO, GitHub Releases, or any production
  target.
- Do not use store credentials, API tokens, or secrets.
- Do not create tags or release commits.
- Do not run destructive git commands such as `git reset --hard` or
  `git checkout --` to discard changes.
- Do not remove, skip, or weaken tests/checks to make validation pass.
- Do not run Playwright or browser end-to-end suites locally.
- Do not reintroduce removed product families.
- Do not add new product surface outside the lean redirect-first scope.
- Do not change storage schema version or perform migrations.
- Do not broaden redirect behavior unless the intended URL behavior is explicit
  and covered by tests.
- Do not alter release publishing workflows.
- Do not edit `.git`, `.codex`, `node_modules`, `build`, `coverage`, generated
  zips, or ignored scratch artifacts except as command outputs.
- Do not change `CLAUDE.md` or `GEMINI.md` away from relative symlinks to
  `AGENTS.md`.
- Do not add non-human attribution anywhere.

## Final Completion Checklist

Run these checks at the end, unless an exact blocker is recorded:

1. `git status --short --branch --ignored=no`
2. `npm run validate`
3. `npm run lint`
4. `npm run format:check`
5. `npm run version:check`
6. `npm test`
7. `npm run lint:firefox`
8. `npm audit --omit=dev`
9. `make`
10. `make firefox`

Final review requirements:

- Review `git diff --stat`.
- Review `git diff` for unintended product behavior changes.
- Check no non-human attribution was added.
- Check `CLAUDE.md` and `GEMINI.md` remain relative symlinks to `AGENTS.md`.
- Check no secrets or credentials were added:
  `rg -n "api[_-]?key|secret|token|password|client_secret|refresh_token" .`
- Check no tests were skipped or weakened:
  `rg -n "describe\\.skip|it\\.skip|test\\.skip|\\.only\\(" tests src modules`
- Check no stale placeholder assertions remain:
  `rg -n "expect\\(true\\)\\.toBe\\(true\\)|Placeholder|manual verification" tests`
- Check removed feature families were not reintroduced:
  `rg -n "commentEnhancements|readingHistory|userTags|keyboardShortcuts|frontend|tracking|referrer|sync|mutedUsers|layoutPresets|sortPreferences|scrollPositions" src modules tests manifest.json rules.json`
- Inventory generated ignored outputs and leave only intentional ones:
  `git status --short --ignored`
- If `make` or package checks still fail because system zip tools are missing,
  record the exact command output and do not fake package validation.
- Summarize completed item IDs, files changed, tests run, blockers, and any
  follow-up decisions needed.
