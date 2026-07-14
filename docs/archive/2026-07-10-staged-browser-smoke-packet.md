# Staged Browser Smoke Packet Plan

## Status

Implemented and locally verified on 2026-07-10. Browser loading and release
actions remain manual.

## Goal

Turn the Chrome and Firefox release-candidate smoke setup into one deterministic
local command that rebuilds both packages, verifies their contents, records
checksums and manifest support metadata, and writes separate blank result sheets
for the two short browser sessions.

## Design

- Add `npm run smoke:prepare`.
- Run the existing package builder and package checker sequentially for Chrome
  and Firefox because they own separate staged directories.
- Write an ignored packet under `artifacts/manual-smoke/v19.1.0/` containing:
  - relative staged-package and zip paths,
  - SHA-256 checksums,
  - source commit and dirty-state flag,
  - manifest version and permission summaries,
  - current Firefox minimum version and data-collection metadata presence,
  - explicit `releaseAuthorized: false`,
  - blank Chrome and Firefox result sheets linked to the canonical checklist.
- Do not load either package, open a browser, alter a profile, change manifest
  policy, tag, publish, or release.

## Test-First Implementation

1. Add a failing package-script test for packet generation from disposable
   staged directories and zips.
2. Require relative paths, valid hashes, distinct Chrome/Firefox manifests,
   blank result sheets, and an explicit no-release boundary.
3. Implement reusable packet generation plus the CLI build/check orchestration.
4. Run focused tests, the full local test suite, lint, formatting, Firefox lint,
   `make`, `make firefox`, and `npm run smoke:prepare` as applicable.
5. Update the manual guide, README, roadmap, changelog, and docs index; archive
   this plan after verification.

## Manual Boundary

The generated packet reduces setup time but cannot prove:

- Chrome unpacked loading,
- Firefox temporary loading and host-permission recovery,
- redirects against live Reddit,
- popup/options visual behavior,
- real browser commands and tab changes.

Those observations remain blank for the human tester. Firefox compatibility and
AMO data-collection metadata remain unchanged unless separately approved.

## Implementation Record

- Added `npm run smoke:prepare`.
- Added deterministic sequential Chrome/Firefox build and package verification.
- Added SHA-256, manifest, permission, source-state, and Firefox support metadata
  capture under ignored `artifacts/manual-smoke/v19.1.0/`.
- Added separate blank Chrome and Firefox result sheets.
- Added explicit no-release, no-publish, no-minimum-version-change, and
  no-data-collection-metadata-change flags.
- Updated the canonical manual guide to use portable staged-package paths.

## Verification Record

- Red test: focused Vitest initially failed because
  `scripts/prepare-smoke-packet.js` did not exist.
- Focused package tests: 4 of 4 passed.
- Full Vitest suite: 201 of 201 passed across 22 files.
- `npm run lint`: passed.
- `npm run format:check`: passed after formatting the two new files.
- `npm run lint:firefox`: zero errors, zero warnings, one expected notice that
  `data_collection_permissions` will be required in the future.
- `make` and `make firefox`: both staged, zipped, and verified successfully.
- `npm run smoke:prepare`: passed; browser sheets remained blank and
  `releaseAuthorized` remained `false`.
- `npm audit --omit=dev`: zero vulnerabilities.
- Not run: Chrome/Firefox loading, live Reddit, browser commands, permission
  recovery, tagging, publishing, upload, or release.
- 2026-07-13 evidence-integrity follow-up: packet output is now restricted to a
  new repository-local directory, existing evidence cannot be overwritten,
  Chrome/Firefox version mismatches fail closed, generated headings use the
  staged manifest version, and the packet records the exact Firefox no-data
  declaration after the tooling-security integration. The smoke-only branch
  passed 203 of 203 tests before the integrated suite added its lint-isolation
  regression.

## Chrome Attempt Record

After explicit action-time approval, Chrome 150.0.7871.101 was launched with a
fresh Windows profile and the verified 42-file staged package. The copied
manifest SHA-256 matched the packet:

```text
b5af62e559d60de8fc45132d876894df24ad85b363326bc63800cb20b2629e42
```

A Chrome extension renderer process appeared, but Windows control stopped
before the extensions page could be inspected because it could not determine
the current browser URL confidently enough to enforce policy. No Reddit page
was visited, no extension setting was changed, and no checklist observation
was made. The user closed Chrome, process inspection showed zero remaining
disposable-profile processes, and the exact temporary Windows staging root was
verified and deleted.

The ignored `chrome-results.md` records the attempt as `blocked` with every
checkbox blank. Do not retry this through fallback keyboard/mouse automation.

## Human-Operated Chrome Follow-Up

On 2026-07-13, the user loaded the same verified package through Chrome's
developer-mode `Load unpacked` flow in a fresh disposable profile. Chrome
opened the extension's onboarding URL with extension ID
`agegecejjpmagfkaiogebnjnfjnoggac`. The user then directly confirmed all four
canonical redirect-baseline checks, including the `/settings` allowlist and
the gallery/video comments-path rewrites.

The owner accepted that bounded evidence for personal use and declined the
remaining Chrome matrix. The unchecked Chrome items and Firefox temporary
add-on session are intentionally deferred until a reported issue or an
explicit release/publishing decision. They are not passed and this partial
session is not complete release evidence. If release validation resumes,
regenerate/stage the packet immediately before the session and record only
directly observed results.
