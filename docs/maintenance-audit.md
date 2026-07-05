# Maintenance Audit

**Audit date:** 2026-07-05

## Audit Metadata

**Supplied prompt-pack path:**
`/mnt/c/Users/jer/Downloads/codex-repo-health-goal-prompts-entrypoint-v5-deep-evidence`

**Resolved prompt-pack root:**
`/mnt/c/Users/jer/Downloads/codex-repo-health-goal-prompts-entrypoint-v5-deep-evidence/codex-repo-health-goals-entrypoint-v5-deep-evidence`

The supplied directory was the parent of one valid prompt-pack root. The root
above was selected because it contains `RUN_THIS_FIRST.md`, `MANIFEST.md`, and
`codex-goals/`.

**Target repo root:** `/home/jer/repos/old-reddit-enhanced`

**Branch/status at audit time:** `master...origin/master`, with unstaged
maintenance changes and untracked archive/report/test files. No files were
staged, committed, pushed, tagged, published, or deployed.

**Prompt-pack files read:**

- `RUN_THIS_FIRST.md`
- `codex-goals/00-shared-repo-native-autonomous-safety-contract.md`
- `codex-goals/00A-deep-evidence-and-coverage-gates.md`
- `codex-goals/12-single-goal-sequential-repo-health-suite.md`
- `codex-goals/01-general-code-quality-docs-maintenance.md`
- `codex-goals/04-test-coverage-regression.md`
- `codex-goals/03-security-privacy-secrets.md`
- `codex-goals/05-ci-automation-developer-workflow.md`
- `codex-goals/06-dependency-package-hygiene.md`
- `codex-goals/07-documentation-onboarding.md`
- `codex-goals/02-architecture-maintainability.md`
- `codex-goals/09-performance-scalability.md`
- `codex-goals/10-database-data-migration-health.md`
- `codex-goals/08-release-readiness.md`
- `codex-goals/11-public-repo-presentation.md`

## Repo Profile

**Purpose/type:** Chrome and Firefox desktop Manifest V3 browser extension for
reliable old Reddit redirection, with a lean set of retained controls.

**Primary stack:** JavaScript, native browser extension scripts, native ES
modules for content modules, `chrome.*`/WebExtensions APIs, npm, Vitest/jsdom,
ESLint, Prettier, `web-ext`, Make packaging targets.

**Package manager/runtime:** npm with `package-lock.json`; Node 20 is declared
in `.nvmrc`, `package.json` engines, GitHub Actions, and repo docs.

**Risk level:** Moderate. Changes can affect redirect behavior, browser
permissions, local storage migration/import/export, packaged extension contents,
and store/privacy claims.

**Repo-local instructions considered:** `AGENTS.md`, `CLAUDE.md`,
`GEMINI.md`, `README.md`, `CONTRIBUTING.md`, `testing-guidelines.md`,
`documentation-guidelines.md`, `roadmap-process.md`, `ROADMAP.md`,
`docs/README.md`, `modules/README.md`, `Makefile`, `package.json`,
`.github/workflows/*.yml`, and local source/test patterns.

**Instruction checks:**

- `CLAUDE.md -> AGENTS.md` and `GEMINI.md -> AGENTS.md` are relative symlinks.
- Repo guidance says not to run Playwright locally in normal maintenance passes;
  browser end-to-end checks were not run.
- Repo guidance requires human-only attribution; no attribution text was added.

## Reviewable Inventory And Coverage

**Inventory commands:** `pwd`, `git rev-parse --show-toplevel`,
`git status --short --branch`, `git ls-files`, `git ls-files | wc -l`,
`find . -maxdepth 3 -type f ...`, and `find src modules tests scripts docs
-type f | xargs wc -l`.

**Inventory evidence:**

- Git tracked files at inventory time: `143`.
- Current non-generated text under `src/`, `modules/`, `tests/`, `scripts/`,
  and `docs/`: about `32,049` lines before this v5 report rewrite.
- Current working tree also has untracked archive files, this report, and
  `tests/logger.test.js`.

**Coverage tier:** Medium. File count is near the small-repo boundary, but the
reviewable text line count exceeds the small-repo threshold because the repo
contains substantial historical documentation.

**Manual coverage performed:**

- Source and extension entry points: `manifest.json`, `rules.json`,
  `src/core/background.js`, `src/core/logger.js`, `src/core/nsfw-redirect.js`,
  `src/core/reddit-permissions.js`, `src/core/storage*.js`,
  `src/content/content-script.js`, `src/content/nsfw-redirect-detector.js`.
- Content modules: `modules/loader.js`, `modules/core/*.js`,
  `modules/optional/*.js`, `modules/shared/*.js`.
- UI: `src/pages/popup/*`, `src/pages/options/*`,
  `src/pages/onboarding/*`, `src/content/styles.css`.
- Tests: representative and changed tests including `tests/background.test.js`,
  `tests/nsfw-redirect.test.js`, `tests/storage.test.js`,
  `tests/storage-migration.test.js`, `tests/options.test.js`,
  `tests/popup.test.js`, `tests/package-scripts.test.js`,
  `tests/rules.test.js`, `tests/patterns.test.js`,
  `tests/nsfw-controls.test.js`, `tests/modules.test.js`,
  `tests/logger.test.js`.
- Tooling/config: `package.json`, `package-lock.json`, `Makefile`,
  `eslint.config.js`, `vitest.config.js`, `.prettierrc`, `.prettierignore`,
  `.gitignore`, `.nvmrc`, `scripts/*.js`.
- CI/release: `.github/workflows/ci.yml`, `release.yml`,
  `dependabot-auto-merge.yml`, `.github/dependabot.yml`.
- Docs/public metadata: `README.md`, `CONTRIBUTING.md`, `PRIVACY.md`,
  `ROADMAP.md`, `CHANGELOG.md`, `RELEASE_NOTES.md`, `docs/README.md`,
  `docs/adr/*.md`, `docs/testing/MANUAL-TEST-v19.1.0.md`,
  `store/description.txt`, `store/detailed-description.md`.

**Exclusions and limits:**

- Excluded generated/dependency/cache output: `.git/`, `node_modules/`,
  `build/`, `coverage/`, `*.zip`, `_metadata/`, `web-ext-artifacts/`.
- Lockfile was checked for presence, metadata consistency, audit/dependency
  health, and diff status, not reviewed line-by-line.
- Image files under `img/` were checked as packaging assets, not visually
  audited pixel-by-pixel.
- Historical `docs/archive/` and `docs/migration/` content was reviewed for
  index accuracy and stale active references; old archived plans were not
  revalidated as current instructions.

## Command And Search Ledger

Use Node.js 20 explicitly in this shell:

```bash
PATH=/home/jer/.nvm/versions/node/v20.20.2/bin:$PATH
```

| Command/search                                                                     | Result                                      | Purpose                                                                   |
| ---------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------- |
| `pwd`                                                                              | Passed                                      | Confirmed current repo context.                                           |
| `git rev-parse --show-toplevel`                                                    | Passed                                      | Confirmed target root.                                                    |
| `git status --short --branch`                                                      | Passed                                      | Recorded unstaged/untracked maintenance diff.                             |
| `git ls-files`                                                                     | Passed                                      | Built tracked file inventory.                                             |
| `find . -maxdepth 3 -type f ...`                                                   | Passed                                      | Included untracked report/archive/test files in inventory.                |
| `find src modules tests scripts docs -type f \| xargs wc -l`                       | Passed                                      | Estimated reviewable text size.                                           |
| `ls -l AGENTS.md CLAUDE.md GEMINI.md`                                              | Passed                                      | Verified agent symlink policy.                                            |
| `node -e 'const p=require("./package.json"); ...'`                                 | Passed with Node 20 PATH                    | Extracted scripts, engines, dependencies, and metadata.                   |
| `rg -n "TODO\|FIXME\|HACK\|XXX\|console\.\|debugger\|..."`                         | Passed; expected hits                       | Reviewed code-quality, logging, static HTML, and test execution patterns. |
| `rg -n "secret\|token\|password\|private key\|credential\|..."`                    | Passed; expected workflow secret references | Checked for committed secrets and sensitive strings.                      |
| `rg -n "sql\|postgres\|sqlite\|prisma\|migration\|schema\|database"`               | Passed; no active DB layer                  | Scoped database/data pass.                                                |
| `rg -n "requestIdleCallback\|MutationObserver\|querySelectorAll\|fetch\("`         | Passed; expected browser hot-path hits      | Scoped performance review.                                                |
| `npm run validate`                                                                 | Passed                                      | Parsed `manifest.json` and `rules.json`.                                  |
| `npm run version:check`                                                            | Passed; `19.1.0` in sync                    | Verified package/manifest version sync.                                   |
| `npm run lint:fix`                                                                 | Passed                                      | Repo-required pre-commit lint fix pass; no files changed.                 |
| `npm run format`                                                                   | Passed                                      | Repo-required pre-commit Prettier pass; no files changed.                 |
| `npm run lint`                                                                     | Passed                                      | ESLint over repo.                                                         |
| `npm run format:check`                                                             | Passed before report rewrite                | Prettier check before final report update.                                |
| `npm test`                                                                         | Passed; `22` files, `200` tests             | Full Vitest suite.                                                        |
| `npm audit --omit=dev`                                                             | Passed; `0` vulnerabilities                 | Production dependency audit.                                              |
| `npm ls --depth=0`                                                                 | Passed                                      | Dependency tree integrity.                                                |
| `npm run lint:firefox`                                                             | Passed with 1 notice                        | Firefox staged extension lint.                                            |
| `make`                                                                             | Passed                                      | Chrome package build and zip content check.                               |
| `make firefox`                                                                     | Passed                                      | Firefox package build and zip content check.                              |
| `make clean`                                                                       | Passed                                      | Removed generated build/zips.                                             |
| `npx prettier --write docs/maintenance-audit.md store/description.txt ...`         | Failed for command selection                | Markdown files formatted, but Prettier has no parser for explicit `.txt`. |
| `npx prettier --write docs/maintenance-audit.md store/detailed-description.md ...` | Passed                                      | Formatted supported touched docs.                                         |
| `git diff --check`                                                                 | Passed                                      | No whitespace errors in tracked diff.                                     |

**Commands not run:** no typecheck command exists; no dedicated docs build
exists; browser end-to-end/Playwright was skipped per repo guidance; publishing,
tagging, deployment, and store uploads were not authorized and were not run.

## Pass Completion Table

| #   | Pass                                        | Status                                                   |
| --- | ------------------------------------------- | -------------------------------------------------------- |
| 1   | General code quality, docs, and maintenance | Fixed changes                                            |
| 2   | Test coverage and regression confidence     | Fixed changes                                            |
| 3   | Security, privacy, and secrets hygiene      | Fixed changes plus owner follow-up                       |
| 4   | CI, automation, and developer workflow      | Fixed documentation mismatch                             |
| 5   | Dependency and package hygiene              | Fixed package metadata; no dependency changes            |
| 6   | Documentation and onboarding                | Fixed stale docs/store copy and archived historical docs |
| 7   | Architecture and maintainability            | Fixed stale modules; deferred broad refactor             |
| 8   | Performance and scalability                 | No-op with evidence                                      |
| 9   | Database, data, and migration health        | No-op for database; storage data surface verified        |
| 10  | Release readiness                           | Fixed release-facing docs; verified builds               |
| 11  | Public repo presentation                    | Fixed public/store-facing claims                         |

No pass was blocked or incomplete. No pass was reordered.

## Pass 1: General Code Quality, Docs, And Maintenance

**Scope decision:** Applies to active extension source, tests, docs, scripts,
and configuration. Broad rewrites, product-scope expansion, dependency upgrades,
and release-policy changes were out of scope.

**Surfaces inspected:** `src/core/background.js`, `src/core/logger.js`,
`src/core/storage*.js`, `src/core/nsfw-redirect.js`,
`src/content/content-script.js`, `src/content/nsfw-redirect-detector.js`,
`modules/**/*.js`, `src/pages/**/*.{html,css,js}`, `manifest.json`,
`rules.json`, `eslint.config.js`, `scripts/*.js`, `tests/*.test.js`,
`README.md`, `docs/README.md`, `modules/README.md`, `PRIVACY.md`,
`ROADMAP.md`.

**Probes/searches:** TODO/FIXME/debug/logging/static HTML/fetch/storage search,
manual source reads, `npm run lint`, `npm run format:check`, `npm test`.

**Candidate findings considered:**

- Fixed: `src/core/logger.js` used `window.Logger` in a classic script path,
  which can fail in MV3 service-worker contexts where `window` is absent.
- Fixed: stale active constants files, `src/core/constants.js` and
  `modules/shared/constants.js`, represented removed feature families and were
  no longer imported by active code.
- Fixed: `eslint.config.js` still referenced removed `src/core/constants.js`.
- Fixed: old v7/v8 manual testing docs and a pre-lean accessibility audit were
  still presented in active docs locations.
- Deferred: splitting `src/core/background.js` into smaller modules would be
  broader than a safe autonomous maintenance pass.

**Change-gate decision:** Implemented changes were local, reversible,
evidence-backed, aligned with the existing script/module style, and covered by
tests or docs verification.

**Verification:** `npm run lint`, `npm run format:check`, and `npm test` passed.

## Pass 2: Test Coverage And Regression Confidence

**Scope decision:** Applies to Vitest/jsdom unit and integration tests. No new
test framework, coverage gate, snapshots, or browser E2E setup was added.

**Surfaces inspected:** `tests/setup.js`, `tests/background.test.js`,
`tests/nsfw-redirect.test.js`, `tests/storage.test.js`,
`tests/storage-migration.test.js`, `tests/options.test.js`,
`tests/popup.test.js`, `tests/package-scripts.test.js`,
`tests/modules.test.js`, `tests/nsfw-controls.test.js`, and changed source.

**Probes/searches:** mapped active source entry points to tests; ran
`npm test`; reviewed package-script test coverage for staged payloads.

**Candidate findings considered:**

- Fixed: missing regression coverage for windowless service-worker logger
  loading.
- Fixed: missing regression coverage for NSFW warning overlays left behind when
  controls are disabled or a subreddit becomes allowed.
- Fixed: missing guard against reintroducing stale active constants files.
- Intentionally unchanged: no browser E2E run locally, following
  `AGENTS.md`/`testing-guidelines.md`.

**Change-gate decision:** Added only targeted tests for observed or fixed
behaviors using the existing Vitest/jsdom pattern. No new framework or broad
coverage policy was introduced.

**Tests added/updated:**

- Added `tests/logger.test.js`.
- Updated `tests/nsfw-controls.test.js`.
- Updated `tests/modules.test.js`.

**Verification:** `npm test` passed with `22` test files and `200` tests.

## Pass 3: Security, Privacy, And Secrets Hygiene

**Scope decision:** Applies to extension permissions, local storage, runtime
messages, DOM rendering, optional Reddit metadata fetches, release workflows,
and public privacy claims. No credential rotation, auth redesign, cloud changes,
or permission-policy decisions were attempted.

**Surfaces inspected:** `manifest.json`, `PRIVACY.md`,
`store/detailed-description.md`, `store/description.txt`,
`.github/workflows/release.yml`, `.github/workflows/dependabot-auto-merge.yml`,
`src/core/background.js`, `src/core/nsfw-redirect.js`,
`src/core/reddit-permissions.js`, `src/core/storage*.js`,
`modules/optional/nsfw-controls.js`, `src/pages/popup/popup.js`,
`src/pages/options/options.js`, tests covering import validation and runtime
messages.

**Probes/searches:** secret/token/password/private-key/credential searches,
dangerous operation search for `eval`, `new Function`, `innerHTML`, `fetch`,
storage API review, `npm audit --omit=dev`, Firefox lint.

**Candidate findings considered:**

- Fixed: `PRIVACY.md` claimed no external network requests and only a simple
  toggle, but the retained extension has local settings/counters and an
  optional direct Reddit subreddit metadata request.
- Fixed: store copy repeated overly broad privacy/permission claims.
- Not an issue: GitHub workflow secret strings are `${{ secrets.* }}`
  references, not committed credentials.
- Not an issue: production code does not use `eval` or `new Function`; those
  are test harness patterns for classic scripts.
- Not an issue: retained `innerHTML` usage creates a fixed NSFW warning fragment
  with no user-controlled input.
- Owner follow-up: Firefox lint reports future
  `MISSING_DATA_COLLECTION_PERMISSIONS` metadata notice.

**Change-gate decision:** Privacy/store copy fixes were factual documentation
corrections. Manifest metadata follow-up was deferred because choosing exact AMO
data-collection metadata is a release-owner decision.

**Verification:** `npm audit --omit=dev` passed with `0` vulnerabilities;
`npm run lint:firefox` passed with `0` errors, `0` warnings, and one future
metadata notice.

## Pass 4: CI, Automation, And Developer Workflow

**Scope decision:** Applies to existing npm scripts, Make targets, GitHub
Actions, Dependabot, Node version declarations, and contributor docs. Adding a
new CI provider, hooks, Docker, or release automation was out of scope.

**Surfaces inspected:** `package.json`, `Makefile`, `.nvmrc`, `README.md`,
`CONTRIBUTING.md`, `testing-guidelines.md`, `.github/workflows/ci.yml`,
`.github/workflows/release.yml`,
`.github/workflows/dependabot-auto-merge.yml`, `.github/dependabot.yml`,
`scripts/*.js`.

**Probes/searches:** package script extraction, workflow reads, `make` target
reads, Node path check, validation/lint/test/build commands.

**Candidate findings considered:**

- Fixed: README development command list omitted `nvm use` and
  `npm run version:check`, despite repo/CI relying on Node 20 and version sync.
- Not an issue: `CONTRIBUTING.md` references `make run`, and the Makefile has a
  `run` target.
- Not an issue: CI validate job mirrors local lint/format/test checks, and
  build job runs `make` and `make firefox`.
- Not changed: release publishing jobs are guarded by repository variables and
  secrets; no publish path was run.

**Change-gate decision:** Documentation-only workflow fixes were made where the
existing repo workflow was clear. CI/release automation was left unchanged
because it already matches the local commands and publication is owner-gated.

**Command matrix:**

| Command                 | Defined in       | Result                                    |
| ----------------------- | ---------------- | ----------------------------------------- |
| `npm ci`                | README/AGENTS/CI | Not rerun; dependencies already installed |
| `npm test`              | `package.json`   | Passed                                    |
| `npm run lint`          | `package.json`   | Passed                                    |
| `npm run format:check`  | `package.json`   | Passed                                    |
| `npm run validate`      | `package.json`   | Passed                                    |
| `npm run version:check` | `package.json`   | Passed                                    |
| `npm run lint:firefox`  | `package.json`   | Passed with one notice                    |
| `make`                  | `Makefile`       | Passed                                    |
| `make firefox`          | `Makefile`       | Passed                                    |
| `make clean`            | `Makefile`       | Passed                                    |

**Verification:** local command matrix above.

## Pass 5: Dependency And Package Hygiene

**Scope decision:** Applies to `package.json`, `package-lock.json`, npm scripts,
devDependencies, `.nvmrc`, and package metadata. Broad upgrades and lockfile
regeneration were avoided.

**Surfaces inspected:** `package.json`, `package-lock.json`, `.nvmrc`,
`README.md`, `Makefile`, `scripts/*.js`, `testing-guidelines.md`.

**Probes/searches:** package metadata extraction, dependency tree check,
production audit, static usage review of dev tools and scripts.

**Candidate findings considered:**

- Fixed: `package.json` description still described a broad old Reddit
  enhancement suite rather than the current lean redirect-first product.
- Not changed: no dependencies were removed because each top-level dependency is
  used by linting, formatting, tests, jsdom, or Firefox/package validation.
- Not changed: no dependency upgrades were forced; `testing-guidelines.md`
  explicitly warns against unattended forced audit upgrades.

**Change-gate decision:** Only package metadata was changed. Dependency
upgrades/removals were deferred because current dependencies are in use and the
safe production audit is already clean.

**Dependency/config change table:**

| Package/config               | Change                                   | Reason                                        | Risk | Verification                                   |
| ---------------------------- | ---------------------------------------- | --------------------------------------------- | ---- | ---------------------------------------------- |
| `package.json` `description` | Updated to lean redirect/control wording | Previous metadata contradicted README/roadmap | Low  | `npm run lint`, `npm test`, `npm ls --depth=0` |

**Verification:** `npm audit --omit=dev` passed; `npm ls --depth=0` passed.

## Pass 6: Documentation And Onboarding

**Scope decision:** Applies to active README, docs index, contributor docs,
module docs, privacy/store copy, roadmap, and current manual test docs. No docs
framework, badges, templates, or new process system was added.

**Surfaces inspected:** `README.md`, `CONTRIBUTING.md`, `AGENTS.md`,
`docs/README.md`, `modules/README.md`, `PRIVACY.md`, `ROADMAP.md`,
`documentation-guidelines.md`, `roadmap-process.md`, `testing-guidelines.md`,
`docs/testing/MANUAL-TEST-v19.1.0.md`, `docs/adr/*.md`,
`docs/archive/`, `store/*.md`, `store/*.txt`.

**Probes/searches:** compared documented commands to `package.json`/Makefile,
reviewed testing docs against current lean scope, checked public privacy and
store claims against source/manifest permissions.

**Candidate findings considered:**

- Fixed: README development command sequence missed `nvm use` and version
  checks.
- Fixed: docs index listed old v7/v8 manual tests as active despite removed
  feature families.
- Fixed: `modules/README.md` referenced a removed shared constants helper.
- Fixed: `ROADMAP.md` test count/date was stale.
- Fixed: `PRIVACY.md` and store copy were stale relative to retained behavior.
- Fixed: this v5 combined report was written in `docs/maintenance-audit.md`.
- Intentionally unchanged: historical migration/archive docs remain historical
  context rather than being rewritten.

**Change-gate decision:** Documentation edits were limited to stale or
misleading active docs and public copy. Historical docs were archived rather
than rewritten to avoid changing old project records.

**Verification:** `npm run format:check` and `git diff --check` passed after
the final report edit.

## Pass 7: Architecture And Maintainability

**Scope decision:** Applies to module boundaries, stale active code, content
module architecture, background-worker responsibilities, and storage/data flow.
No architecture pattern, package split, TypeScript conversion, or broad file
move was introduced.

**Surfaces inspected:** `manifest.json`, `rules.json`,
`src/core/background.js`, `src/core/logger.js`, `src/core/nsfw-redirect.js`,
`src/core/reddit-permissions.js`, `src/core/storage*.js`,
`src/content/content-script.js`, `src/content/nsfw-redirect-detector.js`,
`modules/**/*.js`, `src/pages/**/*.{html,css,js}`, `scripts/*.js`,
`tests/*.test.js`, `AGENTS.md`, `README.md`, `modules/README.md`.

**Architecture map as found:**

- `manifest.json` and `rules.json` define the MV3 extension and static DNR
  redirect rules.
- `src/core/background.js` is the service worker for redirect mode, badges,
  context menus, tab switching, NSFW redirect evaluation, stats, alarms, and
  startup/install reconciliation.
- `src/core/storage-schema.js`, `storage-operations.js`,
  `storage-migration.js`, and `storage.js` define lean schema v5 defaults,
  storage normalization, v5 reset migration, import/export validation, and
  local counters/settings.
- `src/core/nsfw-redirect.js` contains shared URL/metadata helper logic.
- `src/core/reddit-permissions.js` handles Firefox-style host permission
  checks/requests.
- `src/content/content-script.js` imports `modules/loader.js` on
  `old.reddit.com`; `src/content/nsfw-redirect-detector.js` asks the background
  worker to evaluate optional NSFW subreddit redirects on supported Reddit
  hosts.
- `modules/core/` contains retained dark mode, nag blocking, and content
  filtering; `modules/optional/` contains NSFW visibility controls;
  `modules/shared/` contains DOM/page/storage/debug helpers.
- `src/pages/popup/`, `src/pages/options/`, and `src/pages/onboarding/` are
  classic script pages that load core storage helpers directly.
- `scripts/` stages and validates Chrome/Firefox packages without a bundler.

**Probes/searches:** import/reference searches for removed constants, manual
reads of core/module/page scripts, package staging tests, `npm run lint`.

**Candidate findings considered:**

- Fixed: stale active constants files and stale ESLint reference created
  maintenance drag after the lean-core reset.
- Fixed: logger global export now matches service-worker reality.
- Deferred: splitting `src/core/background.js` could improve maintainability but
  would create a broader cross-test refactor and was not required to resolve a
  current defect.

**Change-gate decision:** Removed only stale active files and obsolete config.
The background-worker split was deferred because it would be a broad refactor
without a current failing behavior.

**Verification:** `npm run lint`, `npm test`, `make`, and `make firefox`
passed.

## Pass 8: Performance And Scalability

**Scope decision:** Applies to browser hot paths: content DOM scans, popup
state loading, background tab switching, storage reads, and optional NSFW
metadata fetch/caching. No profiling framework, cache layer, benchmark harness,
or architectural change was introduced.

**Surfaces inspected:** `modules/core/content-filtering.js`,
`modules/core/nag-blocking.js`, `modules/core/dark-mode.js`,
`modules/optional/nsfw-controls.js`, `modules/shared/dom-helpers.js`,
`modules/shared/storage-helpers.js`, `src/core/background.js`,
`src/content/nsfw-redirect-detector.js`, `src/pages/popup/popup.js`,
`src/pages/options/options.js`.

**Probes/searches:** searched for `querySelectorAll`, `MutationObserver`,
`setInterval`, `setTimeout`, `fetch`, event listeners, storage update loops, and
tab loops; manually reviewed the matching hot paths.

**Candidate findings considered:**

- No-op with evidence: content filtering/nag/NSFW loops are bounded to current
  document scans and are refreshed only by initialization or explicit messages.
- No-op with evidence: `src/core/background.js` uses an in-memory `Map` cache
  for subreddit NSFW metadata, avoiding repeated fetches per service-worker
  lifetime.
- No-op with evidence: popup countdown interval is cleared when the temporary
  disable section hides.
- Deferred: if users report large-page slowness, profile old Reddit DOM scans
  before changing selector strategy.

**Change-gate decision:** No performance-specific code changed because the
review found no clear low-risk inefficiency with measurable value. Speculative
caching/profiling infrastructure was deferred.

**Verification:** no performance-specific code was changed; full tests and
package builds passed.

## Pass 9: Database, Data, And Migration Health

**Scope decision:** There is no server database, ORM, SQL schema, migration
directory, seed data, or remote data layer. The applicable data surface is local
browser storage and schema migration/import/export validation.

**Surfaces inspected:** `src/core/storage-schema.js`,
`src/core/storage-operations.js`, `src/core/storage-migration.js`,
`src/core/storage.js`, `tests/storage.test.js`,
`tests/storage-migration.test.js`, `tests/integration.test.js`, docs mentioning
schema v5.

**Probes/searches:** database/ORM/SQL/migration/seed search; storage schema and
import validation review; storage tests.

**Candidate findings considered:**

- No active DB issue: search hits were lockfile package names, docs, and local
  storage schema references rather than a database layer.
- No data migration change: schema v5 reset migration and import validation are
  already covered by tests.
- No production data touched: no remote services or databases were accessed.

**Change-gate decision:** No database changes were applicable. Local storage
schema behavior was left unchanged because existing migration/import tests cover
the current v5 behavior.

**Data safety notes:** no migrations were created, no data was modified outside
local test/package artifacts, and no production credentials or services were
used.

**Verification:** `npm test` passed, including storage and storage-migration
coverage.

## Pass 10: Release Readiness

**Scope decision:** Applies to extension package readiness for Chrome and
Firefox desktop. Publishing, version bumps, tags, store uploads, release
branches, and license decisions were out of scope.

**Surfaces inspected:** `manifest.json`, `package.json`, `package-lock.json`,
`Makefile`, `scripts/build-package.js`, `scripts/check-package.js`,
`scripts/sync-version.js`, `scripts/zip-utils.js`,
`tests/package-scripts.test.js`, `.github/workflows/release.yml`,
`RELEASE_NOTES.md`, `store/description.txt`, `store/detailed-description.md`,
`PRIVACY.md`, `LICENSE.txt`.

**Probes/searches:** version check, Firefox lint, Chrome/Firefox package builds,
zip content verification, store/privacy copy review.

**Candidate findings considered:**

- Fixed: package/store descriptions overclaimed broad old Reddit enhancement or
  "all" link redirection.
- Fixed: release-facing privacy/permission text now matches retained behavior.
- Ready: package/manifest version sync is green at `19.1.0`.
- Ready: Chrome and Firefox staged packages build and pass package checks.
- Owner follow-up: Firefox `data_collection_permissions` metadata should be
  added when release owners choose the exact AMO declaration.
- Not run: publish jobs, store upload, tags, and GitHub release creation.

**Change-gate decision:** Fixed factual release-facing text and metadata only.
Publishing, tagging, version bumps, and Firefox data-collection declarations
were left to release owners.

**Release-readiness checklist:**

| Item                                                    | Status                                |
| ------------------------------------------------------- | ------------------------------------- |
| Version sync between `package.json` and `manifest.json` | Ready                                 |
| Chrome package build/check                              | Ready                                 |
| Firefox package build/check                             | Ready                                 |
| Firefox staged lint                                     | Ready with one future metadata notice |
| Privacy/store copy matches retained behavior            | Fixed                                 |
| Package metadata matches lean scope                     | Fixed                                 |
| Generated artifacts cleaned after verification          | Ready                                 |
| Publishing, tagging, store upload                       | Not run; not authorized               |
| Firefox `data_collection_permissions` metadata          | Owner decision required               |

**Verification:** `npm run version:check`, `npm run lint:firefox`, `make`,
`make firefox`, and `make clean` passed.

## Pass 11: Public Repo Presentation

**Scope decision:** The repo appears public-facing: it has public store links,
store copy, release notes, license, contribution docs, issues/support links, and
package metadata. The pass was limited to factual clarity and safety, not
marketing polish or new governance/process files.

**Surfaces inspected:** `README.md`, `package.json`, `PRIVACY.md`,
`store/description.txt`, `store/detailed-description.md`, `docs/README.md`,
`ROADMAP.md`, `CONTRIBUTING.md`, `LICENSE.txt`, `CHANGELOG.md`,
`RELEASE_NOTES.md`, `.github/workflows/*.yml`.

**Probes/searches:** public-facing claim review against code, manifest,
permissions, package scripts, and current lean-core scope.

**Candidate findings considered:**

- Fixed: `store/description.txt` now says "supported Reddit links" instead of
  "all Reddit links".
- Fixed: `store/detailed-description.md` now explains new-Reddit-only
  exceptions, local/no-analytics privacy posture, optional direct Reddit NSFW
  metadata requests, and current permissions.
- Fixed: `package.json` description now matches README/roadmap scope.
- Not changed: no badges, screenshots, benchmarks, issue templates, security
  policy, code of conduct changes, license choice, or support guarantees were
  added.

**Change-gate decision:** Public-facing changes were limited to correcting
claims against current code and permissions. No marketing assets, governance
files, or public-positioning decisions were introduced.

**Inferred audience/status:** public browser-extension repository and release
candidate, with a lean redirect-first scope.

**Verification:** documentation changes are static; final Prettier and diff
hygiene checks are recorded below.

## Changes Made And Why They Passed The Change Gate

- `src/core/logger.js`: service-worker-safe `globalThis` export for classic
  script loading. Clear MV3 compatibility fix with regression test.
- `modules/optional/nsfw-controls.js`: cleanup stale NSFW overlay/classes when
  controls are disabled, set to show, hidden, or subreddit-allowed. Clear UI
  state bug with regression tests.
- `src/core/constants.js`, `modules/shared/constants.js`, `eslint.config.js`:
  removed stale active constants surfaces and obsolete ESLint reference after
  confirming no active imports.
- `tests/logger.test.js`, `tests/nsfw-controls.test.js`,
  `tests/modules.test.js`: targeted regression/hygiene coverage.
- `CHANGELOG.md`, `README.md`, `RELEASE_NOTES.md`, `docs/README.md`,
  `modules/README.md`, `ROADMAP.md`, `PRIVACY.md`, `store/description.txt`,
  `store/detailed-description.md`: factual docs/metadata corrections matching
  current behavior.
- Archived stale active docs into `docs/archive/` instead of deleting historical
  context.
- `docs/maintenance-audit.md`: v5 combined evidence report.

## Final Verification

All commands used the explicit Node 20 PATH because the default shell did not
load `node`/`npm`.

| Check                   | Status             | Notes                                                                       |
| ----------------------- | ------------------ | --------------------------------------------------------------------------- |
| `npm run validate`      | Passed             | Manifest and rules parse.                                                   |
| `npm run version:check` | Passed             | Versions in sync: `19.1.0`.                                                 |
| `npm run lint:fix`      | Passed             | Repo-required pre-commit lint fix pass; no files changed.                   |
| `npm run format`        | Passed             | Repo-required pre-commit Prettier pass; no files changed.                   |
| `npm run lint`          | Passed             | ESLint clean.                                                               |
| `npm run format:check`  | Passed             | Prettier check clean after final report edit.                               |
| `npm test`              | Passed             | `22` files, `200` tests.                                                    |
| `npm audit --omit=dev`  | Passed             | `0` vulnerabilities.                                                        |
| `npm ls --depth=0`      | Passed             | Dependency tree clean.                                                      |
| `npm run lint:firefox`  | Passed with notice | `0` errors, `0` warnings, one `MISSING_DATA_COLLECTION_PERMISSIONS` notice. |
| `make`                  | Passed             | Chrome package built and zip verified.                                      |
| `make firefox`          | Passed             | Firefox package built and zip verified.                                     |
| `make clean`            | Passed             | Removed `build/` and zip artifacts.                                         |
| `git diff --check`      | Passed             | No whitespace errors in tracked diff.                                       |

The only failed command in the final pass was an explicit targeted Prettier
invocation that included `store/description.txt`; Prettier has no parser for
that file when it is passed directly. The repo-level `npm run format:check`
passed afterward.

**Not applicable/not run:** no TypeScript typecheck script; no docs build
script; no local Playwright/browser E2E per repo guidance; no publish/deploy/tag
commands.

## Final Git Diff Summary

Tracked diff summary at report update time:

```text
22 files changed, 136 insertions(+), 3159 deletions(-)
```

Tracked files changed:

- `CHANGELOG.md`
- `PRIVACY.md`
- `README.md`
- `RELEASE_NOTES.md`
- `ROADMAP.md`
- `docs/ACCESSIBILITY-AUDIT.md`
- `docs/README.md`
- `docs/testing/MANUAL-TEST-v7.0.0.md`
- `docs/testing/MANUAL-TEST-v7.1.0.md`
- `docs/testing/MANUAL-TEST-v7.2.0.md`
- `docs/testing/MANUAL-TEST-v8.0.0.md`
- `eslint.config.js`
- `modules/README.md`
- `modules/optional/nsfw-controls.js`
- `modules/shared/constants.js`
- `package.json`
- `src/core/constants.js`
- `src/core/logger.js`
- `store/description.txt`
- `store/detailed-description.md`
- `tests/modules.test.js`
- `tests/nsfw-controls.test.js`

Untracked files to include with this maintenance diff:

- `docs/archive/2026-02-04-accessibility-audit.md`
- `docs/archive/2026-07-05-maintenance-log.md`
- `docs/archive/MANUAL-TEST-v7.0.0.md`
- `docs/archive/MANUAL-TEST-v7.1.0.md`
- `docs/archive/MANUAL-TEST-v7.2.0.md`
- `docs/archive/MANUAL-TEST-v8.0.0.md`
- `docs/maintenance-audit.md`
- `tests/logger.test.js`

The archived docs appear as deletes plus untracked files until staging; Git
should detect them as renames after staging.

## Remaining Recommendations And Owner Decisions

- Add Firefox
  `browser_specific_settings.gecko.data_collection_permissions` metadata before
  AMO makes the lint notice mandatory.
- Use `nvm use` or the explicit Node 20 PATH in shells where nvm is not loaded.
- Revisit dev-only audit/tooling upgrades separately; do not run
  `npm audit fix --force` unattended.
- Consider a focused retained-UI accessibility pass against current popup,
  options, and onboarding pages.
- Consider a focused background-worker maintainability pass only if
  `src/core/background.js` becomes an active maintenance issue.

## Risks, Assumptions, And Intentionally Unchanged Areas

- No commits, pushes, tags, publishing, deployments, migrations, remote data
  changes, cloud changes, or store uploads were performed.
- No framework, package manager, CI provider, docs system, architecture pattern,
  or dependency upgrade was introduced.
- Browser E2E/manual smoke testing was not performed locally; the current manual
  checklist remains in `docs/testing/MANUAL-TEST-v19.1.0.md`.
- Historical docs were moved to archive rather than rewritten as current
  product guidance.
- The report reflects static/local evidence and repo-native verification; it is
  not a claim that the repository is bug-free, fully secure, or release-ready in
  all environments.

## Code-Adjacent Writing Professionalization Pass - 2026-07-05

### Scope And Safety Inputs

**Audit date:** 2026-07-05

**Audience and maturity assessment:** Old Reddit Enhanced is a public Chrome and
Firefox desktop browser extension in a lean-core release-candidate state. The
appropriate voice is factual, modest, and maintainer-oriented: suitable for
public review, contributor onboarding, extension-store copy, and handoff, while
remaining honest about its narrow redirect-first scope and unreleased v19.1.0
status.

**Repo instructions used:** `AGENTS.md`, with `CLAUDE.md` and `GEMINI.md`
confirmed as relative symlinks to `AGENTS.md`.

**Prompt-pack contract status:** `PROMPT_PACK_ROOT` was not set in the shell.
Bounded searches under `/mnt/c/Users/jer/.codex`, `/home/jer`, and the likely
Windows user directory did not find the requested
`codex-goals/00-shared-repo-native-autonomous-safety-contract.md` or
`codex-goals/00A-deep-evidence-and-coverage-gates.md` files. The prior audit's
recorded prompt-pack root under `/mnt/c/Users/jer/Downloads/...` was also absent
when checked. This pass therefore used the attached prompt's explicit safety
rules plus repo-local instructions, and treated the missing prompt-pack files as
an input limitation rather than a reason to impose outside process.

### Surfaces Inspected

- Top-level docs and metadata: `README.md`, `CONTRIBUTING.md`, `PRIVACY.md`,
  `CHANGELOG.md`, `RELEASE_NOTES.md`, `ROADMAP.md`,
  `documentation-guidelines.md`, `testing-guidelines.md`,
  `roadmap-process.md`, `AGENTS.md`, `package.json`, `manifest.json`,
  `_locales/en/messages.json`, `src/_locales/en/messages.json`, `Makefile`.
- Docs: `docs/README.md`, `docs/maintenance-audit.md`, `docs/adr/*.md`,
  `docs/migration/*.md`, `docs/testing/MANUAL-TEST-v19.1.0.md`, and targeted
  historical docs under `docs/archive/`.
- Store and visible UI copy: `store/description.txt`,
  `store/detailed-description.md`, `src/pages/popup/popup.html`,
  `src/pages/options/options.html`, `src/pages/onboarding/onboarding.html`.
- Source comments and user/developer-facing strings in central files:
  `src/content/content-script.js`, `src/content/nsfw-redirect-detector.js`,
  `src/core/background.js`, `src/core/storage.js`,
  `src/core/storage-migration.js`, `src/core/nsfw-redirect.js`,
  `src/core/reddit-permissions.js`, `src/core/logger.js`, `modules/loader.js`,
  `modules/core/*.js`, `modules/optional/*.js`, `modules/shared/*.js`.
- Scripts and tests: `scripts/build-package.js`, `scripts/check-package.js`,
  `scripts/sync-version.js`, `scripts/zip-utils.js`, and representative tests
  including `tests/background.test.js`, `tests/package-scripts.test.js`,
  `tests/i18n-keys.test.js`, `tests/modules.test.js`,
  `tests/nsfw-redirect.test.js`, `tests/options.test.js`, and
  `tests/popup.test.js`.

### Commands And Probes Run

- Inventory and context: `git status --short`, `git log --oneline -5`,
  `git ls-files | wc -l`, maintained-file `find ... | sort`, and
  `find src modules tests scripts docs store ... | xargs wc -l`.
- Prompt-pack checks: `printenv PROMPT_PACK_ROOT`, targeted `find` commands for
  the required prompt-pack contract files, and direct reads of the prior audit's
  recorded prompt-pack paths, which were missing.
- Targeted wording probes:
  - `rg -n -i "vibe|quick.?and.?dirty|kludge|lol|wtf|stupid|dumb|ugly|gross|yolo|magic|whatever|good enough|don't judge|sorry|short on time|fix later|ask the user|the user|medical school|med school|sleep|weekend|temporary|for now" ...`
  - `rg -n -i "ChatGPT|Codex|Claude|AI generated|generated by AI|assistant|prompt|LLM|agent|telemetry" ...`
  - `rg -n "TODO|FIXME|HACK|XXX|NOTE|BUG" ...`
  - `rg -n -i "Jeremy|author|\\bI\\b|\\bmy\\b|personal|private|email|gmail|hotmail|localhost|127\\.0\\.0\\.1" ...`
  - `rg -n -i "damn|crap|sucks|crazy|insane|idiot|moron|trash|garbage|slop|meme|joke|just works|awesome|amazing|perfect|best-in-class|production.ready|battle.tested|enterprise|guarantee|bulletproof|flawless|world.class|delight" ...`
  - Exact stale-phrase follow-up searches for overbroad redirect claims,
    telemetry wording, `production-ready`, `working perfectly`, `short on time`,
    and `FOIT`.
- Manual reads with `sed` covered the surfaces listed above; search output alone
  was not used as the basis for completion.
- Diff checks: `git diff --stat`, targeted `git diff -- ...`, and
  `git diff --check`.

### Candidate Wording Ledger

| Candidate                                                                                              | Decision              | Rationale                                                                                                 |
| ------------------------------------------------------------------------------------------------------ | --------------------- | --------------------------------------------------------------------------------------------------------- |
| Store, privacy, options, onboarding, and locale copy said or implied all Reddit URLs/links redirect.   | Fixed                 | The extension redirects supported, non-allowlisted Reddit URLs; wording now matches rules and allowlists. |
| `src/content/content-script.js` and migration docs described local module-load reporting as telemetry. | Fixed                 | Current privacy policy says no analytics or telemetry. Wording now uses local/background diagnostics.     |
| `src/content/content-script.js` used the inaccurate acronym `FOIT` for a theme flash.                  | Fixed                 | Removed the acronym and preserved the technical intent.                                                   |
| Migration docs said native modules were `production-ready` or `working perfectly`.                     | Fixed                 | Replaced with evidence-based migration/release-validation wording.                                        |
| Archived v8 manual test note said a step could be skipped if the maintainer was short on time.         | Fixed                 | Rewritten as an optional storage-limit test condition.                                                    |
| `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, and maintenance docs triggered AI/agent searches.               | Left unchanged        | These are intentional repo policy and historical instruction references, not assistant-session residue.   |
| `temporary` hits in code, tests, privacy, store copy, and manual tests.                                | Left unchanged        | They refer to the product's temporary pause behavior or Firefox temporary add-on loading.                 |
| Human names in ADR author/owner fields and license/provenance references.                              | Left unchanged        | They are legitimate human provenance and comply with the repo's attribution policy.                       |
| `package-lock.json` dependency names such as `magic-string`, `agent-base`, and integrity fragments.    | False positive        | Generated dependency metadata was not treated as maintained prose.                                        |
| Archived pre-lean docs containing old feature claims and informal symbols.                             | Mostly left unchanged | They are historical context. Only clearly safe wording fixes were made where they did not alter history.  |

### Changes Made

- Tightened redirect-scope claims in `PRIVACY.md`,
  `store/detailed-description.md`, `src/pages/options/options.html`,
  `src/pages/onboarding/onboarding.html`, `_locales/en/messages.json`, and
  `src/_locales/en/messages.json`.
- Replaced telemetry language with diagnostics language in
  `src/content/content-script.js`, `docs/migration/PHASE-1-COMPLETE.md`,
  `docs/migration/PHASE-7-COMPLETE.md`, and
  `docs/migration/MIGRATION-COMPLETE.md`.
- Removed an inaccurate `FOIT` acronym from `src/content/content-script.js`.
- Replaced overconfident migration language in
  `docs/migration/MIGRATION-COMPLETE.md` and
  `docs/migration/PHASE-3-COMPLETE.md`.
- Reworded one archived optional-test note in
  `docs/archive/MANUAL-TEST-v8.0.0.md`.

### Rewrite Patterns Applied

- Overbroad public claim to precise behavior: "all Reddit links" became
  "supported Reddit links".
- Potentially privacy-conflicting implementation note to local diagnostic note:
  "telemetry" became "local diagnostics".
- Overconfident historical status to evidence-backed status:
  "Production ready" became a dated release-validation statement.
- Personal/time-pressure rationale to durable test-scope rationale:
  "skip if short on time" became "optional unless the storage limit changes".

### Verification For This Pass

All commands used the explicit Node 20 PATH because the default shell did not
load `node`/`npm`.

| Check                      | Status             | Notes                                                                                |
| -------------------------- | ------------------ | ------------------------------------------------------------------------------------ |
| `npx prettier --write ...` | Passed             | Targeted touched-file formatting; only `docs/maintenance-audit.md` wrapping changed. |
| `npm run validate`         | Passed             | `manifest.json` and `rules.json` parse.                                              |
| `npm run version:check`    | Passed             | Versions in sync: `19.1.0`.                                                          |
| `npm run format:check`     | Passed             | Repo formatting check clean.                                                         |
| `npm run lint`             | Passed             | ESLint clean.                                                                        |
| `npm test`                 | Passed             | `22` test files and `200` tests passed.                                              |
| `npm run lint:firefox`     | Passed with notice | `0` errors, `0` warnings, one known `MISSING_DATA_COLLECTION_PERMISSIONS` notice.    |
| `make`                     | Passed             | Chrome staged package and zip verified.                                              |
| `make firefox`             | Passed             | Firefox staged package and zip verified.                                             |
| `make clean`               | Passed             | Removed generated `build/` and zip artifacts.                                        |
| `git diff --check`         | Passed             | No whitespace errors after the final report update.                                  |

### Risks, Assumptions, And Remaining Follow-Up

- The missing prompt-pack files are documented above; no external prompt-pack
  structure was added to the repo.
- No product behavior, public API, package script, storage schema, redirect
  rule, permission, dependency, license, or governance artifact was changed.
- No sensitive personal wording was preserved in this new report; examples are
  summarized rather than reintroducing unnecessary private context.
- Remaining search hits are either legitimate feature terminology, repo policy,
  privacy-policy denials of telemetry, archived historical context, or generated
  dependency metadata.
