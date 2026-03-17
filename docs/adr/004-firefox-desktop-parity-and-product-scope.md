# ADR-004: Support Firefox Desktop With Browser-Targeted Packaging and Remove Experimental Product Surface

**Status**: Accepted
**Date**: 2026-03-16
**Author**: Jeremy Dawson

---

## Context

The project needed to move from advisory Firefox compatibility toward real Firefox desktop support while also reducing product-surface creep from experimental features that were not intended to ship.

At the same time, the extension contained:

- Chrome-oriented MV3 packaging assumptions,
- experimental discovery/community runtime and settings surface,
- an English-only i18n override scaffold that was not backing real multi-locale support.

## Decision

Adopt Firefox desktop as a supported target using browser-targeted staged packaging, and remove the unsupported experimental product surface.

- Build Chrome and Firefox desktop artifacts from separate staged packages.
- Keep one shared feature codebase, but shape browser-specific manifest/runtime packaging where Firefox requires it.
- Make Firefox compatibility validation a required CI check.
- Remove discovery/community experiments from runtime, storage, UI, tests, and docs.
- Keep issue reporting as a supported maintenance feature.
- Remove the runtime language-override scaffold and keep manifest-backed English locale strings only.

## Alternatives Considered

1. **Keep Firefox as advisory-only support** — Rejected. The project goal is feature parity on Firefox desktop.
2. **Keep experiments hidden but in-tree** — Rejected. That preserves maintenance burden for features not intended to ship.
3. **Continue investing in the custom i18n override layer without real locales** — Rejected. It added product/UI complexity without delivering actual translated support.

## Consequences

- Firefox desktop packaging and CI are now explicit first-class workflows.
- The supported product surface is narrower and easier to maintain.
- Upgrade migration removes obsolete experiment/i18n settings instead of carrying dead data forward.
- Future multi-locale support can be reconsidered later from a cleaner English-only baseline.
