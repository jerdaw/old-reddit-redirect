# Staged Browser Smoke Packet Plan

## Status

Authorized by the workspace-wide 2026-07-10 remaining-work design. Browser
loading and release actions remain manual.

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

