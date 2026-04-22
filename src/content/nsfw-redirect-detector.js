"use strict";

/**
 * Detect subreddit-scoped Reddit pages on non-old Reddit hosts and ask the
 * background worker whether an NSFW override redirect should happen.
 */
(function () {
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
  ]);
  const SUBREDDIT_PATH_PATTERN = /^\/r\/([A-Za-z0-9_]+)(?:\/|$)/i;
  const globalObject = typeof window !== "undefined" ? window : globalThis;
  let lastCheckedUrl = null;

  function toUrl(input) {
    if (input instanceof URL) {
      return new URL(input.toString());
    }

    return new URL(String(input), globalObject.location?.href);
  }

  const Detector = {
    /**
     * Determine whether a URL should trigger the background NSFW check.
     * @param {string|URL} input
     * @returns {boolean}
     */
    shouldCheckUrl(input) {
      try {
        const url = toUrl(input);
        return (
          REDDIT_HOSTS.has(url.hostname) &&
          SUBREDDIT_PATH_PATTERN.test(url.pathname)
        );
      } catch {
        return false;
      }
    },

    /**
     * Ask the background worker to evaluate the current subreddit URL.
     * @param {string|URL} input
     * @returns {Promise<boolean>}
     */
    async requestRedirectCheck(input) {
      const url =
        typeof input === "undefined" ? globalObject.location?.href : input;
      if (!this.shouldCheckUrl(url)) {
        return false;
      }

      const normalizedUrl = toUrl(url).toString();
      if (normalizedUrl === lastCheckedUrl) {
        return false;
      }

      lastCheckedUrl = normalizedUrl;

      try {
        await chrome.runtime.sendMessage({
          type: "CHECK_NSFW_SUBREDDIT_REDIRECT",
          url: normalizedUrl,
        });
        return true;
      } catch {
        return false;
      }
    },

    /**
     * Install navigation listeners so SPA transitions still trigger checks.
     */
    init() {
      if (globalObject.__oreNsfwRedirectDetectorInitialized) {
        return;
      }

      globalObject.__oreNsfwRedirectDetectorInitialized = true;
      const rerunCheck = () => {
        queueMicrotask(() => {
          void Detector.requestRedirectCheck(globalObject.location?.href);
        });
      };

      const historyMethods = ["pushState", "replaceState"];
      for (const method of historyMethods) {
        const original = globalObject.history?.[method];
        if (typeof original !== "function") {
          continue;
        }

        globalObject.history[method] = function (...args) {
          const result = original.apply(this, args);
          rerunCheck();
          return result;
        };
      }

      globalObject.addEventListener("popstate", rerunCheck);
      globalObject.addEventListener("pageshow", rerunCheck);
      void Detector.requestRedirectCheck(globalObject.location?.href);
    },
  };

  globalObject.NsfwRedirectDetector = Detector;

  if (
    typeof chrome !== "undefined" &&
    chrome.runtime?.sendMessage &&
    Detector.shouldCheckUrl(globalObject.location?.href)
  ) {
    Detector.init();
  }
})();
