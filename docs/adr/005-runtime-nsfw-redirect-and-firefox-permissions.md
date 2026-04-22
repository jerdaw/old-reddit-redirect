# ADR-005: Use Runtime Metadata For NSFW Subreddit Redirects And Surface Firefox Host-Permission Recovery

**Status**: Accepted
**Date**: 2026-04-22
**Author**: Jeremy Dawson

---

## Context

Two durable issues emerged during the v19.1.0 maintenance and feature pass:

- the new NSFW subreddit override could not be expressed truthfully in `rules.json` alone, because `declarativeNetRequest` can redirect by URL but cannot decide whether a subreddit is NSFW before navigation;
- Firefox MV3 can revoke host permissions after install, which left the extension appearing enabled while Reddit redirects and page-scoped behavior silently stopped working.

The project needed one consistent approach that preserved the existing fast DNR-based redirect path for normal old-Reddit redirects while also supporting the new subreddit-scoped NSFW behavior and making Firefox failure states visible.

## Decision

Keep the main redirect path DNR-based, but implement subreddit-scoped NSFW redirecting and Firefox permission recovery as runtime behavior.

- Add a dedicated early content script to detect subreddit-scoped Reddit URLs that may need NSFW-specific handling.
- Keep NSFW subreddit redirecting separate from `rules.json` and decide it in the background worker using subreddit metadata lookup.
- Keep the NSFW subreddit override off by default.
- Let the NSFW override target `old.reddit.com` specifically, even if the general frontend target is an alternative frontend.
- Treat missing Firefox Reddit host access as a recoverable runtime condition:
  - surface it in popup and options UI,
  - provide a direct permission-request action,
  - reflect the missing-access state in badge/title messaging instead of silently appearing healthy.
- Fail open on subreddit metadata fetch errors or unknown NSFW state rather than forcing redirects on incomplete information.

## Alternatives Considered

1. **Encode NSFW redirecting entirely in `rules.json`** — Rejected. The redirect rules do not know whether a subreddit is NSFW.
2. **Detect NSFW by scraping page DOM on new Reddit** — Rejected. It is more brittle than subreddit metadata lookup and would be tightly coupled to Reddit markup.
3. **Leave Firefox host-permission failures implicit** — Rejected. It creates an "enabled but inert" failure mode that is hard to diagnose and support.

## Consequences

- The main redirect path stays simple and fast for standard URL-based redirection.
- NSFW subreddit redirecting now has a dedicated runtime path with explicit precedence and error handling.
- Firefox support now includes a visible runtime permission-recovery path instead of relying on users to inspect add-on settings manually.
- Manual smoke testing and contributor docs need to include Firefox host-access verification.
