# Development Tooling Security Maintenance

**Status**: Completed and archived
**Owner**: Jeremy Dawson
**Started**: 2026-07-10
**Completed**: 2026-07-13
**Scope**: Resolve the documented dev-only npm audit findings through an explicit, validated tooling upgrade without changing extension behavior or using `npm audit fix --force`.

## Outcome Summary

| Area                   | Before                                       | Result                                             |
| ---------------------- | -------------------------------------------- | -------------------------------------------------- |
| Production audit       | 0 findings                                   | 0 findings                                         |
| Full development audit | 15 findings (6 moderate, 6 high, 3 critical) | 0 findings                                         |
| Direct vulnerable tool | `web-ext@8.10.0`                             | `web-ext@10.4.0`                                   |
| Automated tests        | 200 passing                                  | 204 passing                                        |
| Package validation     | Chrome and Firefox packages verified         | Chrome and Firefox packages verified               |
| Firefox lint           | 0 errors, 1 future metadata notice           | 0 errors, 2 minimum-version compatibility warnings |

The required no-data declaration is now covered by a package regression test.
Firefox 130 support remains unchanged; deciding whether to raise the minimum to
Firefox 140 is explicitly left to the release owner.

Official references:

- <https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/browser_specific_settings>
- <https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/>

## Constraints

- Production dependencies must remain at zero known vulnerabilities.
- Do not change extension source, manifest behavior, permissions, or product scope.
- Do not use `npm audit fix --force`.
- Treat `web-ext` as a build/lint tool upgrade and validate both Chrome and Firefox package paths.
- Preserve the existing Node.js `>=20.0.0` contract.
- Add Firefox's required no-data declaration only if the upgraded official
  linter activates the roadmap's conditional metadata task.

## Plan

### 1. Capture the failing security baseline

- [x] Run `npm ci`.
- [x] Confirm `npm audit --omit=dev` reports zero vulnerabilities.
- [x] Capture the full `npm audit --json` dependency paths.
- [x] Confirm all 15 findings are dev-only and the critical chain is owned by direct dependency `web-ext@8.10.0`.

### 2. Capture the functional baseline

- [x] Run the 204-test Vitest suite after integration with the staged smoke packet.
- [x] Run ESLint, Prettier check, manifest validation, and version consistency.
- [x] Build and verify both Chrome and Firefox packages.
- [x] Run Firefox `web-ext lint` and record its existing data-collection-permissions notice.

### 3. Apply the smallest explicit tooling upgrade

- [x] Upgrade direct dependency `web-ext` to `^10.4.0`.
- [x] Refresh allowed direct tooling versions within their existing ranges so fixed transitive releases are selected.
- [x] Review `package.json` and `package-lock.json`; reject unrelated application dependency or product changes.
- [x] If Web-ext 10 requires Firefox data-collection metadata, first add a
      failing package test, then declare only `required: ["none"]` as documented by
      Mozilla for extensions that do not collect or transmit personal data.

### 4. Verify security and compatibility

- [x] Run `npm ci` from the resulting lockfile.
- [x] Run `npm audit --omit=dev` and full `npm audit`; require both to report zero known vulnerabilities.
- [x] Re-run the complete functional baseline from Step 2.
- [~] Confirm the Firefox lint result and record compatibility warnings.
  - Web-ext exits successfully with zero errors after adding the required
    no-data declaration.
  - It reports two compatibility warnings because Firefox 130 predates the
    declaration introduced in desktop Firefox 140 and Android Firefox 142.
    Raising the existing minimum browser version is a release-owner decision,
    so the implementation preserves Firefox 130 support and records that choice
    in the roadmap.

### 5. Close the documented work

- [x] Remove the completed dev-only audit follow-up from `ROADMAP.md`.
- [x] Add a concise unreleased changelog entry.
- [x] Move this completed plan to `docs/archive/2026-07-10-dev-tooling-security-maintenance.md`.
- [x] Prepare the human-authored branch for normal PR and CI validation after
      GitHub Actions access was confirmed restored on 2026-07-13.
  - Core local implementation commit: `593260c`.
  - The integrated branch retains the reviewed Firefox 130 support decision in
    `ROADMAP.md` and does not authorize a minimum-version change or release.
