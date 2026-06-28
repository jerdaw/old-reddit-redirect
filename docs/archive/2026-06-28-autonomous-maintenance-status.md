# Safe Overnight Work Queue Status (Archived)

Status artifact: `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Source plan: `docs/archive/2026-06-28-autonomous-maintenance-plan.md`

Started: 2026-06-28

## Current Baseline

- Branch: `master`
- Initial status before implementation: `## master...origin/master` with an
  untracked root planning artifact
- Applicable instruction file re-read: `AGENTS.md`
- Additional scope files checked: no `AGENTS.override.md` at repo root and no
  parent `AGENTS.md` or `AGENTS.override.md` one level up
- Current baseline blocker from plan: `npm test` had 1 failing package-script
  test because system `zip` was missing (`spawnSync zip ENOENT`)

## Queue Status

| ID      | Status | Evidence                                                                                          |
| ------- | ------ | ------------------------------------------------------------------------------------------------- |
| ORE-001 | Done   | Internal zip writer/reader added; package validations pass without system `zip` or `unzip`.       |
| ORE-002 | Done   | Popup/options now use `hasRequiredAccess` and `requestRequiredAccess`; regression tests pass.     |
| ORE-004 | Done   | Placeholder module tests replaced with file-backed assertions; validation passes.                 |
| ORE-005 | Done   | Stale statistics visualization tests replaced with lean counter storage tests; validation passes. |
| ORE-006 | Done   | Tab-switching tests now exercise the real background message handler; validation passes.          |
| ORE-014 | Done   | Popup DOM interaction tests added for retained controls; validation passes.                       |
| ORE-015 | Done   | Options DOM interaction tests added for retained controls; validation passes.                     |
| ORE-003 | Done   | Loader refresh handlers and options notifications added for retained modules; validation passes.  |
| ORE-008 | Done   | Real content-filtering tests added for subreddit, keyword, case, empty, and refresh behavior.     |
| ORE-009 | Done   | Real dark-mode tests added for modes, auto matchMedia behavior, and cleanup.                      |
| ORE-010 | Done   | Real nag-blocking tests added for enabled, disabled, selectors, and safe query handling.          |
| ORE-011 | Done   | Duplicated NSFW helper tests replaced with real `applyNsfwControls()` DOM tests.                  |
| ORE-013 | Done   | Import validation now rejects malformed retained settings and NSFW allowlists.                    |
| ORE-022 | Done   | Lean settings export/import round-trip and invalid-import no-mutation tests added.                |
| ORE-016 | Done   | Static rule tests now pin priority ranges, app-host allows, and host-permission parity.           |
| ORE-017 | Done   | Detector tests now cover duplicate suppression, invalid URLs, and SPA navigation hooks.           |
| ORE-007 | Done   | Background runtime tests now cover generated subreddit rule removal/addition behavior.            |
| ORE-021 | Done   | Background runtime tests now cover retained context menu actions and invalid links.               |
| ORE-012 | Done   | NSFW controls storage now normalizes modes, blur range, booleans, and allowlists.                 |
| ORE-018 | Done   | Firefox staged-manifest tests now pin script loading, Gecko metadata, and host parity.            |
| ORE-019 | Done   | Added `.nvmrc` and documented Node 20 local/CI baseline.                                          |
| ORE-020 | Done   | Dev audit follow-up docs now distinguish production audit from dev-tooling upgrades.              |

## Item Notes

### ORE-001 - Remove Packaging Dependence On System Zip Tools

Status: Done

Files changed:

- `scripts/zip-utils.js`
- `scripts/build-package.js`
- `scripts/check-package.js`
- `tests/package-scripts.test.js`
- `Makefile`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/package-scripts.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`
- `npm run package:stage`
- `npm run package:stage:firefox`
- `make`
- `make firefox`

Validation results:

- PASS: package script test, 3 tests.
- PASS: full Vitest suite, 203 tests across 16 files.
- PASS: ESLint.
- PASS: Prettier format check after formatting new files.
- PASS: Chrome and Firefox staging.
- PASS: Chrome and Firefox package builds and package-content checks.

Risks: Packaging tooling changes can affect release artifacts. Keep the change
scoped to archive creation/inspection and preserve package content checks.

Rollback notes: Revert packaging script, package test, and status updates for
this item. Remove generated ignored `build/` output and zip files if needed.

Follow-ups: None for this item.

### ORE-002 - Fix Firefox Permission Helper Wiring

Status: Done

Files changed:

- `src/pages/popup/popup.js`
- `src/pages/options/options.js`
- `tests/reddit-permissions.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/reddit-permissions.test.js`
- `npx vitest run tests/popup-path.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: Reddit permissions helper tests, 6 tests.
- PASS: popup path wiring test, 1 test.
- PASS: full Vitest suite, 205 tests across 16 files.
- PASS: ESLint.
- PASS: Prettier format check.

Risks: Popup/options behavior should remain limited to the existing Firefox
site-access recovery flow.

Rollback notes: Revert permission helper, popup/options, tests, and status
updates for this item.

Follow-ups: None for this item.

### ORE-004 - Replace Placeholder Module Tests With Real Assertions

Status: Done

Files changed:

- `tests/modules.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/modules.test.js`
- `rg -n "expect\\(true\\)\\.toBe\\(true\\)|Placeholder|Phase 1|manual verification" tests/modules.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: module test, 19 tests.
- PASS: placeholder/stale-name search returned no matches.
- PASS: full Vitest suite, 205 tests across 16 files.
- PASS: ESLint.
- PASS: Prettier format check.

Risks: Test edits should assert current retained module/build behavior without
changing runtime behavior.

Rollback notes: Revert `tests/modules.test.js` and status updates for this
item.

Follow-ups: None for this item.

### ORE-005 - Retarget Stale Statistics Tests To Lean Counters

Status: Done

Files changed:

- `tests/stats.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/stats.test.js tests/storage.test.js`
- `rg -n "Weekly|weekly|trend|perSubreddit|Subreddit percentage|history" tests/stats.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: stats/storage targeted tests, 18 tests.
- PASS: removed-scope search now only finds assertions that those fields are absent from defaults.
- PASS: full Vitest suite, 192 tests across 16 files.
- PASS: ESLint.
- PASS: Prettier format check.

Risks: Test edits should remove stale advanced-statistics assumptions without
changing storage behavior unless a current-scope bug is proven.

Rollback notes: Revert `tests/stats.test.js` and status updates for this item.

Follow-ups: None for this item.

### ORE-006 - Exercise Real Tab-Switching Runtime Logic

Status: Done

Files changed:

- `tests/switch-tabs.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/switch-tabs.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: switch-tabs runtime test, 16 tests.
- PASS: full Vitest suite, 178 tests across 16 files.
- PASS: ESLint.
- PASS: Prettier format check.

Risks: Background service worker tests require careful Chrome API isolation.
Prefer test harness changes over runtime behavior changes.

Rollback notes: Revert `tests/switch-tabs.test.js`, any background harness
helpers, and status updates for this item.

Follow-ups: None for this item.

### ORE-014 - Add Popup DOM Interaction Tests

Status: Done

Files changed:

- `tests/popup.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/popup.test.js`
- `npx vitest run tests/popup-path.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: popup interaction tests, 6 tests.
- PASS: popup path wiring test, 1 test.
- PASS: full Vitest suite, 184 tests across 17 files.
- PASS: ESLint.
- PASS: Prettier format check.

Risks: Popup tests execute an IIFE in JSDOM; keep harness setup scoped and avoid
runtime refactors unless a retained behavior bug is proven.

Rollback notes: Revert popup tests, any focused popup fix, and status updates
for this item.

Follow-ups: None for this item.

### ORE-015 - Add Options DOM Interaction Tests

Status: Done

Files changed:

- `tests/options.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/options.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: options interaction tests, 6 tests.
- PASS: full Vitest suite, 190 tests across 18 files.
- PASS: ESLint.
- PASS: Prettier format check.

Risks: Options tests execute an IIFE in JSDOM; keep harness setup scoped and
avoid runtime refactors unless a retained behavior bug is proven.

Rollback notes: Revert options tests, any focused options fix, and status
updates for this item.

Follow-ups: None for this item.

### ORE-003 - Add Content-Script Refresh Message Handling

Status: Done

Files changed:

- `modules/loader.js`
- `modules/core/content-filtering.js`
- `modules/core/nag-blocking.js`
- `modules/optional/nsfw-controls.js`
- `src/pages/options/options.js`
- `tests/modules.test.js`
- `tests/options.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/modules.test.js`
- `npx vitest run tests/options.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: module loader refresh tests, 19 tests.
- PASS: options interaction tests, 6 tests.
- PASS: full Vitest suite, 190 tests across 18 files.
- PASS: ESLint.
- PASS: Prettier format check after formatting `tests/modules.test.js`.

Risks: Live-refresh behavior should stay within retained modules and existing
messages. Unknown messages must remain ignored.

Rollback notes: Revert loader/module refresh edits, options notification edits,
tests, and status updates for this item.

Follow-ups: None for this item.

### ORE-008 - Add Content Filtering Implementation Tests

Status: Done

Files changed:

- `tests/content-filtering.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/content-filtering.test.js tests/modules.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: content-filtering/module targeted tests, 25 tests.
- PASS: full Vitest suite, 196 tests across 19 files.
- PASS: ESLint.
- PASS: Prettier format check.
- Environment note: one initial parallel WSL validation attempt failed before
  running tests with `Wsl/Service/E_UNEXPECTED`; `wsl --shutdown` restored the
  environment, and the same commands passed afterward.

Risks: Content filtering tests should cover retained subreddit/title muting and
the refresh reset behavior without expanding filtering scope.

Rollback notes: Revert content filtering tests, any narrowly scoped content
filtering fix, and status updates for this item.

Follow-ups: None for this item.

### ORE-009 - Add Dark Mode Refresh And Cleanup Tests

Status: Done

Files changed:

- `tests/dark-mode.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/dark-mode.test.js tests/modules.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: dark-mode/module targeted tests, 25 tests.
- PASS: full Vitest suite, 202 tests across 20 files.
- PASS: ESLint.
- PASS: Prettier format check.
- Environment note: one initial WSL validation attempt failed before running
  tests with `Wsl/Service/E_UNEXPECTED`; `wsl --shutdown` restored the
  environment, and the same commands passed afterward.

Risks: Dark mode tests should document existing `auto`, `light`, and `dark`
behavior and listener cleanup without changing user-visible theme semantics.

Rollback notes: Revert dark mode tests, any narrowly scoped dark-mode fix, and
status updates for this item.

Follow-ups: None for this item.

### ORE-010 - Add Nag Blocking Implementation Tests

Status: Done

Files changed:

- `tests/nag-blocking.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/nag-blocking.test.js tests/modules.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: nag-blocking/module targeted tests, 24 tests.
- PASS: full Vitest suite, 207 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check after formatting `tests/nag-blocking.test.js`.

Risks: Nag-blocking tests should stay within the retained single-toggle
selector set and avoid expanding granular nag-blocking behavior.

Rollback notes: Revert nag-blocking tests, any narrowly scoped nag-blocking fix,
and status updates for this item.

Follow-ups: None for this item.

### ORE-011 - Exercise Real NSFW Controls Module

Status: Done

Files changed:

- `tests/nsfw-controls.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/nsfw-controls.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: NSFW controls implementation test, 8 tests.
- PASS: full Vitest suite, 176 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check after formatting `tests/nsfw-controls.test.js`.
- The old file's duplicated pure helper assertions were replaced with
  implementation-backed DOM coverage of disabled/show cleanup, blur, hide,
  current-subreddit allowlist, per-post allowlist, warning overlays, and reveal
  timing.

Risks: NSFW controls tests should import the real retained module and avoid
duplicating behavior in test-only helpers.

Rollback notes: Revert NSFW controls tests, any focused runtime fix, and status
updates for this item.

Follow-ups: None for this item.

### ORE-013 - Tighten Import Validation For Retained Settings

Status: Done

Files changed:

- `src/core/storage-migration.js`
- `tests/storage.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/storage.test.js tests/storage-migration.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: storage/storage-migration targeted tests, 16 tests.
- PASS: full Vitest suite, 179 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check after formatting `src/core/storage-migration.js`.
- Environment note: one initial full `npm test` attempt failed before returning
  test output with `Wsl/Service/E_UNEXPECTED`; `wsl --shutdown` restored the
  environment, and the same command passed afterward.

Risks: Import validation should reject malformed retained settings before
calling setter APIs, while keeping existing valid exports importable.

Rollback notes: Revert storage migration validation edits, storage tests, and
status updates for this item.

Follow-ups: None for this item.

### ORE-022 - Add Import/Export Round-Trip Tests For Lean Settings

Status: Done

Files changed:

- `tests/storage.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/storage.test.js tests/storage-migration.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: storage/storage-migration targeted tests, 18 tests.
- PASS: full Vitest suite, 181 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check.

Risks: Round-trip tests should verify lean retained settings only, without
reintroducing counters or removed feature families into import/export behavior.

Rollback notes: Revert storage migration tests, any narrowly scoped migration
fix, and status updates for this item.

Follow-ups: None for this item.

### ORE-016 - Add Redirect Rule And Manifest Parity Tests

Status: Done

Files changed:

- `tests/rules.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/rules.test.js tests/patterns.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: rules/patterns targeted tests, 43 tests.
- PASS: full Vitest suite, 186 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check.

Risks: Rule/manifest tests should document the current redirect and allowlist
contract without changing public URL behavior.

Rollback notes: Revert redirect/manifest parity tests, any narrowly scoped rule
fix, and status updates for this item.

Follow-ups: None for this item.

### ORE-017 - Add NSFW Redirect Detector SPA Regression Tests

Status: Done

Files changed:

- `tests/nsfw-redirect.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/nsfw-redirect.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: NSFW redirect focused suite, 18 tests.
- PASS: full Vitest suite, 189 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check.

Risks: Detector tests should pin duplicate suppression and SPA navigation hooks
without broadening redirect behavior.

Rollback notes: Revert detector tests, any focused detector fix, and status
updates for this item.

Follow-ups: None for this item.

### ORE-007 - Add Dynamic Subreddit Rule Regression Coverage

Status: Done

Files changed:

- `tests/background.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/background.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: background focused suite, 4 tests.
- PASS: full Vitest suite, 189 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check after formatting `tests/background.test.js`.

Risks: Background tests should exercise dynamic rule generation through runtime
listeners without exposing broad internals or changing redirect behavior.

Rollback notes: Revert background tests, any harness helper changes, and status
updates for this item.

Follow-ups: None for this item.

### ORE-021 - Add Context Menu Runtime Tests

Status: Done

Files changed:

- `tests/background.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/background.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: background focused suite, 8 tests.
- PASS: full Vitest suite, 193 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check.
- Environment note: one initial focused-test attempt failed before returning
  test output with `Wsl/Service/E_UNEXPECTED`; `wsl --shutdown` restored the
  environment, and the same command passed afterward.

Risks: Context menu tests should exercise retained actions through the real
background listener without changing menu scope.

Rollback notes: Revert background context menu tests, any focused runtime fix,
and status updates for this item.

Follow-ups: None for this item.

### ORE-012 - Normalize NSFW Controls Storage

Status: Done

Files changed:

- `src/core/storage.js`
- `tests/storage.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/storage.test.js tests/nsfw-controls.test.js`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: storage/NSFW-controls targeted tests, 29 tests.
- PASS: full Vitest suite, 197 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check after formatting `src/core/storage.js`.

Risks: Storage normalization tightens user-setting values; keep ranges aligned
with the current UI and schema defaults.

Rollback notes: Revert storage normalization edits, related storage/NSFW tests,
and status updates for this item.

Follow-ups: None for this item.

### ORE-018 - Add Firefox Staged Manifest Tests

Status: Done

Files changed:

- `tests/package-scripts.test.js`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npx vitest run tests/package-scripts.test.js`
- `npm run lint:firefox`
- `npm test`
- `npm run lint`
- `npm run format:check`

Validation results:

- PASS: package-script focused suite, 3 tests.
- PASS: Firefox extension lint, 0 errors and 0 warnings.
- PASS: full Vitest suite, 197 tests across 21 files.
- PASS: ESLint.
- PASS: Prettier format check.
- Known notice remains: `MISSING_DATA_COLLECTION_PERMISSIONS`; no metadata was
  added because the exact AMO declaration is a manual review item.
- Environment note: one initial focused-test attempt failed before returning
  test output with `Wsl/Service/E_UNEXPECTED`; `wsl --shutdown` restored the
  environment, and the same command passed afterward.

Risks: Firefox packaging tests should verify staged-manifest behavior without
publishing or changing AMO metadata unless the expected declaration is clear.

Rollback notes: Revert package tests, any narrowly scoped staging fix, and
status updates for this item.

Follow-ups: Review the future AMO data-collection permission declaration before
adding manifest metadata.

### ORE-019 - Add Local Node Version Guidance

Status: Done

Files changed:

- `.nvmrc`
- `README.md`
- `CONTRIBUTING.md`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npm run format:check`
- `npm run lint`

Validation results:

- PASS: Prettier format check.
- PASS: ESLint.

Risks: Node guidance should reduce local/CI drift without changing package
dependencies or forcing a version manager.

Rollback notes: Revert docs/version-file changes and status updates for this
item.

Follow-ups: None for this item.

### ORE-020 - Document Dev Audit Follow-Up Without Force Upgrades

Status: Done

Files changed:

- `ROADMAP.md`
- `testing-guidelines.md`
- `docs/archive/2026-06-28-autonomous-maintenance-status.md`

Commands run:

- `npm run format:check`
- `npm audit --omit=dev`

Validation results:

- PASS: Prettier format check.
- PASS: production dependency audit found 0 vulnerabilities.

Risks: Audit notes should distinguish production dependency safety from
dev-tooling follow-up and must not change dependency files.

Rollback notes: Revert documentation-only changes and status updates for this
item.

Follow-ups: Manual review remains needed before any forced dev-tooling audit
upgrade, especially the `web-ext@10.4.0` path.

## Final Inventory

Completed: ORE-001, ORE-002, ORE-003, ORE-004, ORE-005, ORE-006, ORE-007,
ORE-008, ORE-009, ORE-010, ORE-011, ORE-012, ORE-013, ORE-014, ORE-015,
ORE-016, ORE-017, ORE-018, ORE-019, ORE-020, ORE-021, ORE-022.

Partially Done: none.

Blocked: none.

Not Started: none.

Final completion checklist:

- PASS: `git status --short --branch --ignored=no` showed a clean tracked
  worktree on `master`, ahead of origin.
- PASS: `npm run validate`.
- PASS: `npm run lint`.
- PASS: `npm run format:check`.
- PASS: `npm run version:check`.
- PASS: `npm test`, 197 tests across 21 files.
- PASS: `npm run lint:firefox`, 0 errors and 0 warnings. Known notice:
  `MISSING_DATA_COLLECTION_PERMISSIONS`.
- PASS: `npm audit --omit=dev`, 0 vulnerabilities.
- PASS: `make`.
- PASS: `make firefox`.

Final review:

- `git diff --stat` and `git diff --exit-code` showed no final tracked diff
  before this final status update.
- Non-human attribution search found only the policy text in `AGENTS.md`.
- `CLAUDE.md` and `GEMINI.md` remain relative symlinks to `AGENTS.md`.
- Secret-pattern search found only planning/archive prose about checking
  secrets, not credentials.
- Disabled/focused test search found no `describe.skip`, `it.skip`,
  `test.skip`, or `.only(` matches.
- Placeholder search found no `expect(true).toBe(true)`, `Placeholder`, or
  `manual verification` matches in `tests/`.
- Removed-feature-family search found only intentional absence tests,
  legacy-reset fixtures, sync storage mocks, and docs that describe removed
  scope.
- Ignored generated outputs present after final validation: `build/`,
  `node_modules/`, `old-reddit-enhanced.zip`, and
  `old-reddit-enhanced-firefox.zip`.
