"use strict";

/**
 * Lean-core storage schema for Old Reddit Enhanced.
 */

(function () {
  function getTodayDate() {
    return new Date().toISOString().split("T")[0];
  }

  const SCHEMA_VERSION = 5;
  const MAX_MUTED_SUBREDDITS = 100;
  const MAX_MUTED_KEYWORDS = 200;
  const MAX_NSFW_ALLOWED_SUBREDDITS = 100;

  const DEFAULTS = {
    _schemaVersion: SCHEMA_VERSION,
    enabled: true,
    debug: { enabled: false },
    stats: {
      totalRedirects: 0,
      todayRedirects: 0,
      todayDate: getTodayDate(),
      lastRedirect: null,
    },
    temporaryDisable: {
      active: false,
      expiresAt: null,
      duration: 30 * 60 * 1000,
      restoreEnabled: null,
    },
    subredditOverrides: {
      whitelist: [],
      mutedSubreddits: [],
    },
    nsfwRedirect: { enabled: false },
    contentFiltering: {
      mutedKeywords: [],
      caseSensitive: false,
    },
    darkMode: { enabled: "auto" },
    nagBlocking: { enabled: true },
    nsfwControls: {
      enabled: false,
      visibility: "show",
      blurIntensity: 10,
      revealOnHover: true,
      showWarning: true,
      allowedSubreddits: [],
    },
  };

  const globalObject = typeof window !== "undefined" ? window : globalThis;
  globalObject.StorageSchema = {
    SCHEMA_VERSION,
    DEFAULTS,
    MAX_MUTED_SUBREDDITS,
    MAX_MUTED_KEYWORDS,
    MAX_NSFW_ALLOWED_SUBREDDITS,
  };
})();
