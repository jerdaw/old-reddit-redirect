# AGENTS.md

Contributor and automation instructions for this repository.

## Quick Reference

| Command                | Purpose                                  |
| ---------------------- | ---------------------------------------- |
| `npm ci`               | Install dependencies from lockfile       |
| `npm test`             | Run the Vitest suite (203 tests)         |
| `npm run dev`          | Live-reload dev server                   |
| `npm run lint:fix`     | Fix linting issues                       |
| `npm run format`       | Format with Prettier                     |
| `npm run lint:firefox` | Lint staged extension for Firefox checks |
| `make`                 | Build verified extension zip             |
| `make firefox`         | Build verified Firefox desktop zip       |

## Project Overview

**Type:** Browser extension (Chrome + Firefox desktop)
**Purpose:** Reliable old Reddit redirection with a small core set of controls
**API:** Manifest V3 with `declarativeNetRequest`
**Tooling:** Node.js 20+
**Storage schema:** v5 lean-core defaults

## Critical Rules

### Git Commit Policy

Only human contributors should be credited in commits or documentation.
Non-human attribution is prohibited in commit messages, `Co-Authored-By:`
trailers, docs, code comments, release notes, or any other project text.

### Agent File Policy

- `CLAUDE.md` and `GEMINI.md` must remain relative symlinks to `AGENTS.md`.
- Keep contributor/automation guidance in `AGENTS.md`; do not maintain divergent
  copies.

### Code Style

- ESLint strict mode, `no-var`, `prefer-const`.
- Prettier with 2-space indent, double quotes, trailing commas where configured.
- Wrap extension scripts in IIFEs where the surrounding file pattern does so.
- Run `npm run lint:fix && npm run format` before committing.

### Security

- Avoid introducing OWASP top 10 vulnerabilities.
- Never commit sensitive data or credentials.
- Validate user input at system boundaries.

## Architecture

### Core Files

| File                            | Purpose                                      |
| ------------------------------- | -------------------------------------------- |
| `manifest.json`                 | Base extension manifest                      |
| `rules.json`                    | Declarative net request redirect rules       |
| `src/core/background.js`        | Service worker for redirects, stats, menus   |
| `src/core/storage.js`           | Lean storage API                             |
| `src/core/storage-schema.js`    | Schema v5 lean defaults                      |
| `src/core/storage-migration.js` | v5 reset migration and lean import/export    |
| `src/content/content-script.js` | Entry point that imports the module loader   |
| `src/content/styles.css`        | Dark mode, nag blocking, filtering, NSFW CSS |
| `modules/loader.js`             | Lean content module orchestrator             |
| `src/pages/popup/`              | Popup UI                                     |
| `src/pages/options/`            | Options UI                                   |

### Retained Content Modules

- `modules/core/dark-mode.js`
- `modules/core/nag-blocking.js`
- `modules/core/content-filtering.js`
- `modules/optional/nsfw-controls.js`
- `modules/shared/*`

Removed feature families should not be reintroduced without an explicit product
decision: alternative frontends, tracking/referrer rewrites, subreddit
suggestions, clipboard/offscreen helpers, per-tab redirect state, icon/badge
preference systems, settings sync, comment experience, reading/browsing memory,
user identity tools, custom content-page keyboard shortcuts, advanced reporting,
advanced theming, advanced filtering, granular nag controls, and in-extension
support flows.

## Redirect Rule Priority System

Rules in `rules.json` use priority ordering where higher priorities are handled
first:

| Priority | Purpose                                        | Rule IDs |
| -------- | ---------------------------------------------- | -------- |
| 3        | Allowlist paths that must stay on new Reddit   | 1-5      |
| 2        | Special redirects for gallery, videos, headers | 10-12    |
| 1        | Domain redirect logic                          | 20-22    |

## Testing

High-signal test areas:

- Redirect rules and URL transforms.
- Background toggle, badge, custom pause duration, and tab switching.
- Subreddit exceptions and subreddit muting.
- Basic keyword filtering.
- Dark mode `auto`, `light`, and `dark`.
- Single-toggle nag blocking.
- Storage schema v5 reset migration.
- Popup/options loading without removed feature sections.
- i18n keys used by remaining UI.

Do not run Playwright locally in normal maintenance passes; leave browser
end-to-end runs to GitHub CI when quota allows.

## Manual Testing Checklist

1. `https://reddit.com` redirects to `old.reddit.com`.
2. `https://reddit.com/settings` stays on new Reddit.
3. `https://reddit.com/gallery/abc123` redirects to
   `old.reddit.com/comments/abc123`.
4. `Alt+Shift+R` toggles redirect on/off.
5. Extension icon badge shows `OFF` when disabled.
6. Popup pause accepts and remembers a custom minute value.
7. Muted subreddits are hidden on aggregate feeds.
8. Muted title keywords hide matching posts.
9. Dark mode only accepts `auto`, `light`, and `dark`.
10. In Firefox, verify Reddit host access is granted if redirects appear enabled
    but inert.
