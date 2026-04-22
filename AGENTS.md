# AGENTS.md

Contributor and automation instructions for this repository.

---

## Quick Reference

| Command                | Purpose                                  |
| ---------------------- | ---------------------------------------- |
| `npm ci`               | Install dependencies from lockfile       |
| `npm test`             | Run test suite (948 tests)               |
| `npm run dev`          | Live-reload dev server                   |
| `npm run lint:fix`     | Fix linting issues                       |
| `npm run format`       | Format with Prettier                     |
| `npm run lint:firefox` | Lint staged extension for Firefox checks |
| `make`                 | Build verified extension zip             |
| `make firefox`         | Build verified Firefox desktop zip       |

---

## Project Overview

**Type:** Browser extension (Chrome + Firefox desktop)
**Purpose:** Enhances old.reddit.com with redirects, dark mode, content filtering, and more
**API:** Manifest V3 with `declarativeNetRequest`
**Tooling:** Node.js 20+
**Tests:** Vitest (948 tests across 40 suites)

---

## Critical Rules

### Git Commit Policy

**IMPORTANT**: Only human contributors should be credited in commits or documentation. Non-human attribution is prohibited in commit messages, `Co-Authored-By:` trailers, docs, code comments, release notes, or any other project text.

### Agent File Policy

- `CLAUDE.md` and `GEMINI.md` must remain relative symlinks to `AGENTS.md`
- Keep contributor/automation guidance in `AGENTS.md`; do not maintain divergent copies

### Code Style

- **ESLint**: Strict mode, no-var, prefer-const
- **Prettier**: 2-space indent, double quotes, trailing commas (ES5)
- **Pattern**: All code wrapped in IIFE to avoid global scope pollution
- **Pre-commit**: Run `npm run lint:fix && npm run format` before committing

### Security

- Avoid introducing OWASP top 10 vulnerabilities (XSS, injection, etc.)
- Never commit sensitive data or credentials
- Validate all user input at system boundaries

---

## Architecture

### Core Files

| File                            | Purpose                                                     |
| ------------------------------- | ----------------------------------------------------------- |
| `manifest.json`                 | Base extension manifest used for browser-targeted packaging |
| `rules.json`                    | Declarative net request redirect rules                      |
| `src/core/background.js`        | Service worker (toggle, stats, context menus)               |
| `src/core/storage.js`           | Centralized storage abstraction with sync                   |
| `src/core/logger.js`            | Logging utility with configurable levels                    |
| `src/core/frontends.js`         | Alternative frontend configurations                         |
| `src/content/content-script.js` | Entry point (25 lines) that imports modular loader          |
| `src/content/styles.css`        | Content script CSS (themes, nag blocking)                   |
| `src/content/keyboard-utils.js` | Keyboard utilities and shortcut handling                    |
| `src/content/suggestions.js`    | Subreddit suggestions                                       |
| `src/content/offscreen.html/js` | Clipboard access (MV3)                                      |
| `modules/`                      | Modular features (lazy + conditional loaded)                |
| `src/pages/popup/`              | Extension popup UI (HTML/JS/CSS)                            |
| `src/pages/options/`            | Full options page (HTML/JS/CSS + constants module)          |
| `src/pages/onboarding/`         | First-run experience (HTML/JS/CSS)                          |

### Modular Architecture (v19.0.0+)

**Structure:** Native ES6 modules with lazy loading (no bundler)

```
content-script.js (25 lines) → modules/loader.js → Feature modules
```

**Module Categories:**

- **Core** (always loaded): dark-mode, accessibility, nag-blocking, content-filtering
- **Comments** (lazy: /comments/ only): color-coding, navigation, inline-images, minimap
- **Feed** (lazy: feed pages): feed-modes, sort-preferences
- **Optional** (conditional: when enabled): user-tags, nsfw-controls, layout-presets, reading-history
- **Shared** (imported by all): page-detection, dom-helpers, storage-helpers, constants, debug-helpers

**Benefits:**

- 13.8% smaller bundle (181KB → 156KB)
- 33-53% fewer lines executed per page
- 100-150ms faster page load
- ~40KB lower memory usage

**Documentation:**

- `modules/README.md` - Comprehensive guide to modular architecture
- `docs/migration/MIGRATION-COMPLETE.md`, `docs/migration/PHASE-1-COMPLETE.md` through `docs/migration/PHASE-7-COMPLETE.md`

### Redirect Rule Priority System

Rules in `rules.json` use priority ordering (higher = processed first):

| Priority | Purpose                                        | Rule IDs |
| -------- | ---------------------------------------------- | -------- |
| 3        | Allowlist (paths that must stay on new Reddit) | 1-5      |
| 2        | Special redirects (gallery, videos, headers)   | 10-12    |
| 1        | Domain redirects (main redirect logic)         | 20-22    |

**Allowlisted paths** (don't exist on old Reddit):

- `/media`, `/mod`, `/poll`, `/settings`, `/topics`, `/vault`, `/avatar`, `/talk`, `/coins`, `/premium`, `/predictions`, `/rpan`
- Subdomains: `chat.reddit.com`, `mod.reddit.com`, `sh.reddit.com`

### Rule Types

- `redirect`: Transform URL (host, path, or regex substitution)
- `allow`: Skip redirect rules (for allowlisting)
- `modifyHeaders`: Modify request headers

---

## Testing

### Test Suites

The suite currently covers 40 files and 948 tests. High-signal areas include:

- Redirect rules and URL transforms: `rules.test.js`, `patterns.test.js`, `switch-tabs.test.js`
- Core infrastructure: `storage.test.js`, `storage-helpers.test.js`, `background.test.js`, `integration.test.js`
- Comment features: `comments.test.js`, `comment-minimap.test.js`, `breadcrumbs.test.js`, `comment-search.test.js`, `bookmarks.test.js`
- Feed, filtering, privacy, and accessibility: `feed-enhancements.test.js`, `advanced-keyword-filtering.test.js`, `privacy*.test.js`, `accessibility.test.js`
- Packaging and release automation: `package-scripts.test.js`
- Upgrade and support flows: `storage-migration.test.js`, `issue-reporter.test.js`

### Running Tests

```bash
npm test              # Run all tests
npm run test:watch    # Watch mode
npm run lint:firefox  # Firefox compatibility lint for staged package
```

Do not run Playwright locally in normal maintenance passes; leave browser-end-to-end runs to GitHub CI when quota allows.

### Manual Testing Checklist

1. `https://reddit.com` → redirects to `old.reddit.com`
2. `https://reddit.com/settings` → stays on new Reddit (allowlisted)
3. `https://reddit.com/gallery/abc123` → redirects to `old.reddit.com/comments/abc123`
4. Alt+Shift+R → toggles redirect on/off
5. Extension icon badge shows "OFF" when disabled
6. Whitelisted NSFW subreddit still redirects to `old.reddit.com` when the NSFW override setting is enabled
7. In Firefox, verify Reddit host access is still granted if redirects appear enabled but inert

---

## Feature Summary by Version

### v6.0.0 - Dark Mode & Content Filtering

- Auto/Light/Dark/OLED themes
- Nag blocking (login prompts, app prompts)
- Bot auto-collapse (13 bots including AutoModerator)
- Subreddit/keyword/domain muting

### v7.x - Comment Enhancements

- Color-coded depth indicators
- Navigation buttons (Shift+J/K)
- Inline image expansion

### v8.x-v10.x - User Experience

- Sort order memory per subreddit
- User tagging (500 tags, 12 colors)
- Scroll position memory (24-hour retention)

### v11.x - Feed & Privacy

- Compact/text-only modes
- Tracking parameter removal (32 params)
- Referrer control policies
- AI overview blocking

### v12.x - Advanced Filtering

- User muting (500 users)
- Regex keyword support
- Flair/score filtering
- Customizable keyboard shortcuts with chord support

### v13.x-v19.x - Content Controls & Navigation

- Reading history tracking (optional, local-only)
- Layout presets (save/restore UI configurations)
- Accessibility enhancements (focus indicators, ARIA)
- Navigation enhancements (permalink highlighting, parent navigation)
- NSFW content controls (blur, hide, per-subreddit allowlist)
- Optional NSFW subreddit redirect override for whitelisted communities
- Comment thread minimap (visual navigation)

---

## Adding Features

### New Redirect Rule

Add to `rules.json`:

```json
{
  "id": 23,
  "priority": 1,
  "condition": {
    "urlFilter": "||example.reddit.com/*",
    "resourceTypes": ["main_frame"]
  },
  "action": {
    "type": "redirect",
    "redirect": {
      "transform": { "host": "old.reddit.com" }
    }
  }
}
```

### New Allowlist Path

Add priority 3 rule:

```json
{
  "id": 6,
  "priority": 3,
  "action": { "type": "allow" },
  "condition": {
    "urlFilter": "||reddit.com/newfeature/*",
    "resourceTypes": ["main_frame"]
  }
}
```

**Note:** Regex capture groups use `\\1`, `\\2`, etc.

---

## Debugging

### Chrome

1. `chrome://extensions/` → Enable Developer mode
2. Click "Inspect views: service worker"
3. Check Console for errors

### Firefox

1. `about:debugging#/runtime/this-firefox`
2. Find extension → Click "Inspect"
3. If redirects look enabled but do nothing, verify Reddit host access is still granted in `about:addons` → extension `Permissions`

### Common Issues

| Problem                            | Solution                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| Rules not applying                 | Check `chrome.declarativeNetRequest.getEnabledRulesets()`                            |
| Firefox redirect is "on" but inert | Check Firefox host permissions for Reddit origins; they can be revoked after install |
| Toggle not working                 | Verify `RULESET_ID` matches "ruleset_1"                                              |
| Redirect loops                     | Ensure allowlist priority >= redirect priority                                       |
| Regex not matching                 | Test at regex101.com (ECMAScript flavor)                                             |

---

## CI/CD

GitHub Actions workflows:

**`.github/workflows/ci.yml`** — runs on every push/PR to master:

1. **Validate**: JSON/JS syntax, ESLint, Prettier
2. **Build**: Create zip, verify contents, upload artifact

**`.github/workflows/dependabot-auto-merge.yml`** — auto-merges Dependabot PRs:

- Patch and minor dev-dependency updates are squash-merged automatically once CI passes
- Major version bumps remain open for manual review
- Grouped weekly (Mondays) via `.github/dependabot.yml`

---

## File Structure

```
├── manifest.json          # Extension manifest (V3, ES modules)
├── rules.json             # Redirect rules
├── src/                   # Source code
│   ├── core/              # Core modules
│   │   ├── background.js  # Service worker
│   │   ├── storage.js     # Storage layer
│   │   ├── logger.js      # Logging utility
│   │   └── frontends.js   # Alternative frontend configs
│   ├── content/           # Content scripts
│   │   ├── content-script.js  # Entry point (25 lines, imports loader)
│   │   ├── styles.css         # Injected CSS
│   │   ├── keyboard-utils.js  # Keyboard utilities
│   │   ├── suggestions.js     # Subreddit suggestions
│   │   ├── offscreen.html     # Clipboard access (MV3)
│   │   └── offscreen.js
│   └── pages/             # UI pages
│       ├── popup/         # Extension popup (HTML/JS/CSS)
│       ├── options/       # Options page (HTML/JS/CSS)
│       └── onboarding/    # First-run UX (HTML/JS/CSS)
├── modules/               # Modular features
│   ├── loader.js          # Module orchestrator
│   ├── shared/            # Shared utilities
│   ├── core/              # Always-loaded features
│   ├── comments/          # Lazy-loaded for /comments/
│   ├── feed/              # Lazy-loaded for feeds
│   ├── optional/          # Conditionally loaded features
│   └── support/           # Support utilities such as issue reporting
├── img/                   # Icons (16-128px)
├── tests/                 # Test suites (948 tests)
├── scripts/               # Build scripts
├── store/                 # Store metadata
└── docs/                  # Documentation
    ├── migration/         # Modular architecture migration docs
    ├── testing/           # Manual test checklists
    └── archive/           # Historical planning documents
```
