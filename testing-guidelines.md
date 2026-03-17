# Testing Guidelines

Use fast local checks to keep the repo healthy without overloading CI quotas.

## Default Local Verification

- Run `npm test` for the Vitest suite.
- Run `npm run lint` and `npm run format:check` before committing.
- Run `npm run lint:firefox` when packaging, manifest, background/runtime, or browser-support changes are involved.
- Run `make` and `make firefox` when build/package behavior changes.

## Browser Testing

- Do not run Playwright locally in routine maintenance passes.
- Leave browser end-to-end coverage to GitHub CI when quota allows.
- Prefer targeted manual checks and package validation over adding expensive CI jobs while on limited GitHub Actions quota.

## Test Changes

- Add or update tests whenever behavior, packaging rules, storage migrations, or support boundaries change.
- Remove tests that only cover deleted product surface.
- Keep the suite focused on supported features; do not preserve tests for intentionally removed experiments.
