"use strict";

(function (root) {
  const REDDIT_ORIGINS = Object.freeze([
    "*://reddit.com/*",
    "*://www.reddit.com/*",
    "*://new.reddit.com/*",
    "*://np.reddit.com/*",
    "*://nr.reddit.com/*",
    "*://ns.reddit.com/*",
    "*://amp.reddit.com/*",
    "*://i.reddit.com/*",
    "*://m.reddit.com/*",
    "https://old.reddit.com/*",
  ]);

  async function hasRequiredAccess() {
    if (!chrome.permissions?.contains) {
      return true;
    }

    try {
      return await chrome.permissions.contains({
        origins: [...REDDIT_ORIGINS],
      });
    } catch (error) {
      root.Logger?.warn?.("Failed to check Reddit host permissions:", error);
      return true;
    }
  }

  async function requestRequiredAccess() {
    if (!chrome.permissions?.request) {
      return false;
    }

    try {
      return await chrome.permissions.request({
        origins: [...REDDIT_ORIGINS],
      });
    } catch (error) {
      root.Logger?.error?.("Failed to request Reddit host permissions:", error);
      return false;
    }
  }

  root.RedditPermissions = {
    REQUIRED_ORIGINS: REDDIT_ORIGINS,
    hasRequiredAccess,
    requestRequiredAccess,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
