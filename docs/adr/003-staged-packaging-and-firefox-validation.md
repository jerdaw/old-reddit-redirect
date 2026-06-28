# ADR-003: Stage Extension Artifacts Before Zipping and Lint Firefox Against the Staged Package

**Status**: Accepted
**Date**: 2026-03-16
**Author**: Jeremy Dawson

---

## Context

The repository had drifted into three different “truths” for release automation:

- `make` zipped selected files directly from the repo root,
- `web-ext lint` ran against the repo root instead of the packaged extension shape,
- the manifest relied on root `_locales/` while the zip did not include that directory.

This created false signals:

- Firefox lint reported errors for repo-only files such as build scripts,
- the packaged artifact could omit files required by `default_locale`,
- CI and release automation were validating different inputs.

## Decision

Adopt a staged package directory as the single source of truth for build and Firefox validation.

- Build a staged extension payload under `build/package`
- Copy only release-relevant files into the staged payload
- Zip from the staged payload, not directly from the repo root
- Create and inspect zip artifacts with repository Node tooling rather than
  relying on host `zip` or `unzip` binaries
- Verify that required files are present and repo-only files are absent before using the zip
- Run `web-ext lint` against the staged payload
- Treat Firefox compatibility as advisory in general CI, but keep it as a blocking check before Firefox publication

## Alternatives Considered

1. **Keep zipping from the repo root** — Rejected. It allowed packaging drift and did not match what Firefox lint should validate.
2. **Lint the repo root and ignore known false positives** — Rejected. That bakes in noise instead of validating the real artifact.
3. **Split Chrome and Firefox manifests immediately** — Rejected for now. That is a product/support decision, not a prerequisite for truthful packaging.

## Consequences

- `make` now depends on the staged package scripts and verifies the final zip contents.
- Local and CI package checks no longer depend on system `zip` or `unzip`
  tools being installed.
- Firefox lint now reflects actual extension compatibility issues instead of repo-root noise.
- CI no longer blocks Chrome-first validation on known Firefox MV3 incompatibilities.
- Firefox publishing remains explicitly gated, making the support boundary visible and intentional.
