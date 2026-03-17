# Roadmap Process

Use the roadmap to track active work only.

## Active Work

- Keep `ROADMAP.md` focused on current priorities, deferred work, and genuinely open decisions.
- Remove items from active sections once they are fully implemented and documented.
- Add any remaining follow-up work that still matters after a maintenance pass or release-scope change.

## Completing A Plan

When a plan or maintenance pass is fully implemented:

1. Update `CHANGELOG.md` with the shipped or unreleased outcome.
2. Update `ROADMAP.md` to remove completed items and keep only remaining follow-up.
3. Record the completed work in `docs/archive/` using a dated log or archived plan.
4. Update `docs/README.md` if a new ADR, archive log, or process doc was added.

## Archiving

- Name archived logs with an ISO date prefix when possible, for example `2026-03-16-firefox-parity-maintenance-log.md`.
- Include status, owner, dates, and a concise completed/remaining summary.
- Archived documents are historical records and should not remain referenced as active plans unless they still drive unfinished work.
