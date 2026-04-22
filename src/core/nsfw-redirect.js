"use strict";

/**
 * Shared helpers for subreddit-scoped NSFW redirects.
 */
(function () {
  const OLD_REDDIT_HOST = "old.reddit.com";
  const REDDIT_HOSTS = new Set([
    "reddit.com",
    "www.reddit.com",
    "new.reddit.com",
    "np.reddit.com",
    "nr.reddit.com",
    "ns.reddit.com",
    "amp.reddit.com",
    "i.reddit.com",
    "m.reddit.com",
    "reddit.com.onion",
    "www.reddit.com.onion",
  ]);
  const SUBREDDIT_PATH_PATTERN = /^\/r\/([A-Za-z0-9_]+)(?:\/|$)/i;

  function toUrl(input) {
    if (input instanceof URL) {
      return new URL(input.toString());
    }

    return new URL(String(input));
  }

  const NsfwRedirect = {
    OLD_REDDIT_HOST,

    /**
     * Normalize a subreddit identifier for storage and fetch lookups.
     * @param {string} subreddit
     * @returns {string|null}
     */
    normalizeSubredditName(subreddit) {
      if (typeof subreddit !== "string") {
        return null;
      }

      const normalized = subreddit.trim().replace(/^r\//i, "").toLowerCase();
      return /^[a-z0-9_]+$/i.test(normalized) ? normalized : null;
    },

    /**
     * Check whether a URL belongs to a Reddit host that can be redirected.
     * @param {string} hostname
     * @returns {boolean}
     */
    isRedirectHostname(hostname) {
      return REDDIT_HOSTS.has(String(hostname).toLowerCase());
    },

    /**
     * Extract subreddit name from a Reddit URL.
     * @param {string|URL} input
     * @returns {string|null}
     */
    extractSubredditFromUrl(input) {
      try {
        const url = toUrl(input);
        const match = url.pathname.match(SUBREDDIT_PATH_PATTERN);
        return match ? this.normalizeSubredditName(match[1]) : null;
      } catch {
        return null;
      }
    },

    /**
     * Determine whether a URL is eligible for subreddit-scoped NSFW checks.
     * @param {string|URL} input
     * @returns {boolean}
     */
    isEligibleSubredditUrl(input) {
      try {
        const url = toUrl(input);
        if (url.hostname === OLD_REDDIT_HOST) {
          return false;
        }

        if (!this.isRedirectHostname(url.hostname)) {
          return false;
        }

        return this.extractSubredditFromUrl(url) !== null;
      } catch {
        return false;
      }
    },

    /**
     * Build the old.reddit.com redirect target while preserving path/query/hash.
     * @param {string|URL} input
     * @returns {string}
     */
    buildOldRedditUrl(input) {
      const url = toUrl(input);
      url.hostname = OLD_REDDIT_HOST;
      return url.toString();
    },

    /**
     * Build a subreddit metadata endpoint URL.
     * @param {string} subreddit
     * @returns {string|null}
     */
    buildSubredditAboutUrl(subreddit) {
      const normalized = this.normalizeSubredditName(subreddit);
      if (!normalized) {
        return null;
      }

      return `https://www.reddit.com/r/${normalized}/about.json?raw_json=1`;
    },

    /**
     * Read the NSFW state from Reddit's subreddit metadata payload.
     * @param {Object} payload
     * @returns {boolean|null}
     */
    parseSubredditAboutPayload(payload) {
      const over18 = payload?.data?.over18;
      return typeof over18 === "boolean" ? over18 : null;
    },

    /**
     * Apply redirect precedence rules for the NSFW subreddit override.
     * @param {Object} state
     * @param {boolean} state.tempDisableActive
     * @param {boolean} state.tabDisabled
     * @param {boolean} state.featureEnabled
     * @param {boolean|null} state.subredditIsNsfw
     * @returns {boolean}
     */
    shouldRedirectForNsfwSubreddit(state) {
      return (
        state?.tempDisableActive !== true &&
        state?.tabDisabled !== true &&
        state?.featureEnabled === true &&
        state?.subredditIsNsfw === true
      );
    },
  };

  const globalObject = typeof window !== "undefined" ? window : globalThis;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = NsfwRedirect;
  } else {
    globalObject.NsfwRedirect = NsfwRedirect;
  }
})();
