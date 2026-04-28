# Modules

The content script loads a small native ES module graph without a bundler.

```text
src/content/content-script.js -> modules/loader.js -> retained feature modules
```

## Retained Modules

- `modules/core/dark-mode.js` applies `auto`, `light`, and `dark` theme modes.
- `modules/core/nag-blocking.js` applies one maintained selector set behind one
  `nagBlocking.enabled` toggle.
- `modules/core/content-filtering.js` hides muted subreddits and posts whose
  titles match muted keywords.
- `modules/optional/nsfw-controls.js` optionally blurs or hides NSFW posts.
- `modules/shared/` contains page, DOM, storage, constants, and debug helpers.

## Removed Modules

The lean-core reset removed alternative frontend routing, tracking/referrer
rewrites, subreddit suggestions, clipboard/offscreen helpers, per-tab redirect
state, comment experience modules, feed enhancement modules, reading/browsing
memory, user identity tools, layout presets, accessibility preference modules,
compliance/support modules, and content-page keyboard shortcut utilities.

## Loader Contract

`modules/loader.js` initializes retained modules in parallel and registers
cleanup callbacks from `window.orrCleanup`. New content-page code should only be
added when it directly supports the redirect-centered product shape.
