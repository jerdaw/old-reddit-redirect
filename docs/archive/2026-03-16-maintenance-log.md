---
title: "Maintenance Log"
status: archived
owner: jer
created: 2026-03-16
archived: 2026-03-16
last_updated: 2026-03-16
tags:
  - maintenance
  - packaging
  - docs
  - ci
  - roadmap
---

# Maintenance Log (2026-03-16)

Owner: jer  
Status: archived  
Last updated: 2026-03-16

Scope: Complete release-readiness maintenance that could be automated from the repo itself:
staged packaging, workflow cleanup, docs/roadmap reconciliation, contributor guidance cleanup,
packaging regression coverage, and author metadata hygiene.

## Completed

- [x] Added staged extension packaging and zip verification scripts
- [x] Updated `make` to build from the staged payload and verify package contents
- [x] Scoped `web-ext lint` to the staged extension instead of the repo root
- [x] Moved Firefox compatibility lint to advisory CI while keeping it blocking before Firefox publish
- [x] Synced `package-lock.json` to current `package.json`
- [x] Updated README, roadmap, contributor docs, release notes draft, and docs index
- [x] Added ADR-003 for staged packaging and Firefox validation policy
- [x] Added regression tests for package staging and zip verification
- [x] Verified `CLAUDE.md` and `GEMINI.md` are relative symlinks to `AGENTS.md`
- [x] Cleaned active contributor docs to avoid non-human attribution language
- [x] Verified build, lint, format, tests, and version checks

## Remaining Follow-Up

- [ ] Decide whether Firefox publishing remains a target with the current MV3 service-worker gap
- [ ] Resolve or defer remaining dev-only `npm audit` findings that require tooling upgrades
- [ ] Complete multi-locale i18n rollout beyond the English-only foundation
- [ ] Decide how discovery/community features should be positioned in future releases

## Notes

The repository did not contain `documentation-guidelines.md`, `roadmap-process.md`, or
`testing-guidelines.md` during this pass, so maintenance followed the repo’s existing ADR,
archive-log, and roadmap conventions.
