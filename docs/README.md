# Documentation Index

This directory contains detailed documentation for the Old Reddit Enhanced project.

## Architecture Decision Records (`adr/`)

Significant architectural and project decisions:

- **[ADR-001](adr/001-rebrand-to-old-reddit-enhanced.md)** — Rebrand to Old Reddit Enhanced (2026-02-24)
- **[ADR-002](adr/002-comprehensive-audit-2026-02.md)** — Comprehensive security, reliability, and performance audit (2026-02-26)
- **[ADR-003](adr/003-staged-packaging-and-firefox-validation.md)** — Stage release artifacts before zipping and scope Firefox validation to the packaged extension (2026-03-16)
- **[ADR-004](adr/004-firefox-desktop-parity-and-product-scope.md)** — Support Firefox desktop with browser-targeted packaging and remove experimental product surface (2026-03-16)
- **[ADR-005](adr/005-runtime-nsfw-redirect-and-firefox-permissions.md)** — Keep standard redirects DNR-based while handling NSFW subreddit redirects and Firefox host-permission recovery at runtime (2026-04-22)
- **[ADR-006](adr/006-lean-core-reset.md)** — Reset product scope to reliable old Reddit redirection plus a small retained control surface (2026-04-28)

## Migration Documentation (`migration/`)

Documentation of the modular architecture migration (v19.0.0):

- **MIGRATION-COMPLETE.md** - Complete migration summary and learnings
- **PHASE-1-COMPLETE.md** - Foundation and feature flag setup
- **PHASE-2-COMPLETE.md** - Core modules extraction
- **PHASE-3-COMPLETE.md** - Comment features modularization
- **PHASE-7-COMPLETE.md** - Legacy code removal and finalization

Key outcomes:

- Native ES6 modules with a small retained content loader.
- Historical migration metrics are retained here as archive context; current
  runtime scope is defined by `README.md` and `ROADMAP.md`.

## Testing Documentation (`testing/`)

Manual test checklists for major releases:

- **MANUAL-TEST-v19.1.0.md** - Current Chrome/Firefox release smoke test

Older v7 and v8 manual test checklists cover removed feature families and now
live in `docs/archive/` as historical context.

## Archive (`archive/`)

Historical planning and implementation documents:

- **IMPLEMENTATION-LOG.md** - Development history and decisions
- **IMPLEMENTATION-PLAN-v7.md** through **v12.3.md** - Version planning docs
- **2026-02-15-v23-stabilization-plan.md** - Archived stabilization plan (completed)
- **2026-02-15-maintenance-plan.md** - Archived maintenance plan (completed)
- **2026-02-24-maintenance-log.md** - Rebrand + maintenance log (completed)
- **2026-03-16-maintenance-log.md** - Release-readiness maintenance log (completed)
- **2026-03-16-firefox-parity-maintenance-log.md** - Firefox parity and product-scope cleanup log (completed)
- **2026-04-22-v19.1.0-maintenance-log.md** - v19.1.0 maintenance, Firefox runtime recovery, and NSFW redirect completion log
- **2026-04-28-lean-core-feature-reduction-log.md** - Lean-core feature reduction and settings reset log
- **2026-06-28-autonomous-maintenance-plan.md** - Archived unattended maintenance queue
- **2026-06-28-autonomous-maintenance-status.md** - Completed unattended maintenance status log
- **2026-07-05-maintenance-log.md** - Deep evidence repo-health and code-adjacent writing maintenance log
- **2026-07-10-staged-browser-smoke-packet.md** - Local Chrome/Firefox build,
  hash, manifest, and blank-result packet preparation log
- **2026-07-10-dev-tooling-security-maintenance.md** - Web-ext security upgrade,
  no-data manifest declaration, and Firefox compatibility decision record
- **2026-02-04-accessibility-audit.md** - Historical options-page accessibility audit from the pre-lean-core UI
- **MANUAL-TEST-v7.0.0.md** through **MANUAL-TEST-v8.0.0.md** - Historical manual checks for removed feature families
- **PHASE-\*-SUMMARY.md** - Phase completion summaries
- **SINK-IT-FEATURE-ANALYSIS.md** - Feature comparison analysis

These documents are kept for historical reference but represent completed work.

## Active Documentation (root directory)

For actively maintained documentation, see the project root:

- **README.md** - Project overview and installation
- **AGENTS.md** - Contributor and automation instructions
- **CHANGELOG.md** - User-facing version history
- **CONTRIBUTING.md** - Contributor guidelines
- **ROADMAP.md** - Future plans and priorities
- **documentation-guidelines.md** - Documentation maintenance conventions
- **roadmap-process.md** - How active work is tracked and archived
- **testing-guidelines.md** - Local verification and CI-scope conventions
- **RELEASE_NOTES.md** - Store/release copy and highlights
- **PRIVACY.md** - Privacy policy
- **LICENSE.txt** - MIT License

Temporary implementation plans should live in the project root while active and be moved into `docs/archive/` once completed.
