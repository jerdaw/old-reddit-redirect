# Testing Guidelines

Use fast local checks to keep the repo healthy without overloading CI quotas.

## Default Local Verification

- Run `npm test` for the Vitest suite.
- Run `npm run lint` and `npm run format:check` before committing.
- Run `npm run lint:firefox` when packaging, manifest, background/runtime, or browser-support changes are involved.
- Run `make` and `make firefox` when build/package behavior changes.
- Run Firefox lint and package/build commands sequentially; they recreate shared
  `build/package*` staging directories.

## Browser Testing

- Do not run Playwright locally in routine maintenance passes.
- Leave browser end-to-end coverage to GitHub CI when quota allows.
- Prefer targeted manual checks and package validation over adding expensive CI jobs while on limited GitHub Actions quota.

## Dependency Audits

- Use `npm audit --omit=dev` as the production dependency audit check.
- Treat full `npm audit --audit-level=moderate` findings as dev-tooling follow-up work unless production dependencies are affected.
- Do not run `npm audit fix --force` unattended. The current forced audit path includes a breaking `web-ext@10.4.0` upgrade and needs manual review.

## Test Changes

- Add or update tests whenever behavior, packaging rules, storage migrations, or support boundaries change.
- Remove tests that only cover deleted product surface.
- Keep the suite focused on supported features; do not preserve tests for intentionally removed experiments.
