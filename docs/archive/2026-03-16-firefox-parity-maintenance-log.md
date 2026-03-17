---
title: "Firefox Parity And Product Scope Maintenance Log"
status: archived
owner: jer
created: 2026-03-16
archived: 2026-03-16
last_updated: 2026-03-16
tags:
  - maintenance
  - firefox
  - packaging
  - docs
  - roadmap
---

# Firefox Parity And Product Scope Maintenance Log (2026-03-16)

Owner: jer  
Status: archived  
Last updated: 2026-03-16

Scope: Complete the Firefox desktop parity/product-scope cleanup pass and reconcile the repo documentation, tests, roadmap, and packaging around the supported product.

## Completed

- [x] Added browser-targeted staged packaging for Chrome and Firefox desktop
- [x] Made Firefox compatibility validation a required CI check
- [x] Added a Firefox desktop package build target and verification path
- [x] Removed discovery/community experiments from runtime, storage, tests, and docs
- [x] Removed the language override/runtime i18n scaffold and kept English-only manifest-backed page localization
- [x] Added storage migration cleanup for deprecated experiment and i18n keys
- [x] Kept issue reporting as a supported product feature under a non-experimental module path
- [x] Updated README, AGENTS, CONTRIBUTING, ROADMAP, CHANGELOG, and docs index
- [x] Added ADR-004 plus repo process docs for documentation, roadmap updates, and testing
- [x] Verified tests, lint, format, Firefox lint, and Chrome/Firefox package builds

## Remaining Follow-Up

- [ ] Reduce current `web-ext lint` warning volume from existing `innerHTML` usage where practical
- [ ] Add Firefox data collection metadata if/when AMO makes `browser_specific_settings.gecko.data_collection_permissions` mandatory
- [ ] Continue monitoring GitHub Actions usage and avoid adding quota-heavy jobs until needed
- [ ] Update GitHub Actions dependencies/runtime before the announced Node 24 switchover for JavaScript actions

## Notes

This pass added `documentation-guidelines.md`, `roadmap-process.md`, and `testing-guidelines.md` because the repository did not previously contain them.
