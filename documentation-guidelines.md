# Documentation Guidelines

Documentation should match the shipped product and current support posture.

## Source Of Truth

- `README.md` explains the supported feature set and installation/use.
- `AGENTS.md` captures contributor and automation rules.
- `ROADMAP.md` tracks active priorities and deferred work.
- `CHANGELOG.md` records user-facing changes.
- `docs/adr/` stores accepted architectural and project decisions.
- `docs/archive/` stores completed plans and maintenance logs.

## When To Update Docs

- Update `README.md`, `ROADMAP.md`, and `CHANGELOG.md` for any shipped product-surface change.
- Update `AGENTS.md` and `CONTRIBUTING.md` when contributor workflows, test counts, support targets, or repo policies change.
- Add or update an ADR when a change alters packaging strategy, support boundaries, or other long-lived technical decisions.
- Add an archive log when a maintenance pass or implementation plan is completed and no longer active.

## Style

- Prefer concise factual language over narrative.
- Use exact versions, dates, and support boundaries where relevant.
- Do not credit non-human contributors in docs, release notes, comments, or trailers.
- Keep archived documents clearly marked as historical context, not active policy.

## Placement

- Active process/contributor docs live in the repo root.
- Architecture decisions live in `docs/adr/`.
- Completed plans/logs move to `docs/archive/`.
