# Old Reddit Enhanced

Old Reddit Enhanced is a lean browser extension for keeping Reddit links on
old.reddit.com, with a small set of quality-of-life controls around that core
redirect behavior.

> [!NOTE]
> Originally based on [old-reddit-redirect](https://github.com/tom-james-watson/old-reddit-redirect) by Tom Watson.

## Core Features

- Redirect `reddit.com`, `www.reddit.com`, mobile Reddit, and related Reddit
  subdomains to old Reddit.
- Keep browser-command redirect toggling with `Alt+Shift+R`.
- Toggle redirects globally or pause them for a remembered custom number of
  minutes.
- Keep selected subreddit exceptions on new Reddit.
- Optionally redirect allowlisted NSFW communities to old Reddit even when the
  main redirect is off.
- View lightweight redirect counters for today and all time.
- Use a simple `auto`, `light`, and `dark` display mode.
- Block common Reddit nags and clutter with one toggle.
- Mute subreddits and title keywords.
- Optionally blur or hide NSFW posts.

## Removed In The Lean-Core Reset

The extension no longer includes alternative frontends, tracking/referrer
rewrites, subreddit suggestions, clipboard/offscreen helpers, per-tab redirect
state, custom icon/badge/notification preferences, settings sync, comment
enhancements, reading or browsing memory, user tagging, user muting, custom
content-page keyboard shortcuts, advanced reporting, advanced visual presets,
advanced filtering, granular nag categories, or in-extension support/reporting
flows.

Upgrading to storage schema v5 resets extension settings to lean defaults and
preserves only install/onboarding state.

## Redirected Domains

- `reddit.com`
- `www.reddit.com`
- `np.reddit.com`
- `amp.reddit.com`
- `i.reddit.com`
- `m.reddit.com`
- `new.reddit.com`
- `nr.reddit.com`
- `ns.reddit.com`

## Development

Use Node.js 20 or newer. CI runs on Node 20, and `.nvmrc` pins that local
baseline for version managers that support it.

```bash
nvm use
npm ci
npm test
npm run lint
npm run format:check
npm run validate
npm run version:check
npm run smoke:prepare
```

`npm run smoke:prepare` rebuilds and verifies the Chrome and Firefox staged
packages, records hashes and manifest support metadata, and writes separate
blank browser result sheets under ignored `artifacts/manual-smoke/v19.1.0/`.
It does not open a browser, tag, publish, upload, or authorize a release.
It refuses output outside the repository or an existing packet directory so
earlier manual evidence is not overwritten; preserve or move an earlier packet
before regenerating, or pass a new ignored path with `-- --output-dir <path>`.

## Links

- [Chrome extension](https://chrome.google.com/webstore/detail/old-reddit-redirect/dneaehbmnbhcippjikoajpoabadpodje)
- [Firefox extension](https://addons.mozilla.org/firefox/addon/old-reddit-redirect)
- [Privacy Policy](PRIVACY.md)
