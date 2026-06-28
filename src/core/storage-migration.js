"use strict";

/**
 * Storage migration module for the lean-core schema.
 */

(function () {
  const globalObject = typeof window !== "undefined" ? window : globalThis;
  const { SCHEMA_VERSION, DEFAULTS } = globalObject.StorageSchema;

  function handleLastError() {
    void chrome.runtime?.lastError;
  }

  function storageSet(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, () => {
        handleLastError();
        resolve();
      });
    });
  }

  function storageClear(area) {
    return new Promise((resolve) => {
      if (!chrome.storage?.[area]?.clear) {
        resolve();
        return;
      }
      chrome.storage[area].clear(() => {
        handleLastError();
        resolve();
      });
    });
  }

  async function resetToLeanDefaults(preserved = {}) {
    await Promise.all([storageClear("local"), storageClear("sync")]);
    await storageSet({ ...DEFAULTS, ...preserved });
  }

  const StorageMigration = {
    async migrateFromLegacy(getAll, set, _remove, initialize) {
      const all = await getAll();

      if (!all._schemaVersion) {
        const rulesets = await new Promise((resolve) => {
          chrome.declarativeNetRequest.getEnabledRulesets((rs) => {
            handleLastError();
            resolve(rs || []);
          });
        });
        await set("_schemaVersion", SCHEMA_VERSION);
        await set("enabled", rulesets.includes("ruleset_1"));
        await initialize();
        return;
      }

      if (all._schemaVersion >= SCHEMA_VERSION) {
        return;
      }

      const preserved = {};
      if ("onboardingComplete" in all) {
        preserved.onboardingComplete = all.onboardingComplete;
      }
      if (chrome.storage?.local) {
        await resetToLeanDefaults(preserved);
      } else {
        await set("_schemaVersion", SCHEMA_VERSION);
        if ("onboardingComplete" in preserved) {
          await set("onboardingComplete", preserved.onboardingComplete);
        }
      }
    },

    async exportSettings(getAll) {
      const all = await getAll();
      return {
        _exportVersion: 3,
        _exportDate: new Date().toISOString(),
        _extensionVersion: chrome.runtime.getManifest().version,
        subredditOverrides:
          all.subredditOverrides || DEFAULTS.subredditOverrides,
        nsfwRedirect: all.nsfwRedirect || DEFAULTS.nsfwRedirect,
        darkMode: all.darkMode || DEFAULTS.darkMode,
        nagBlocking: all.nagBlocking || DEFAULTS.nagBlocking,
        contentFiltering: all.contentFiltering || DEFAULTS.contentFiltering,
        nsfwControls: all.nsfwControls || DEFAULTS.nsfwControls,
      };
    },

    async importSettings(data, setters) {
      const validation = this.validateImport(data);
      if (!validation.valid) {
        throw new Error(`Invalid import: ${validation.errors.join(", ")}`);
      }

      const entries = [
        ["subredditOverrides", setters.setSubredditOverrides],
        ["nsfwRedirect", setters.setNsfwRedirect],
        ["darkMode", setters.setDarkMode],
        ["nagBlocking", setters.setNagBlocking],
        ["contentFiltering", setters.setContentFiltering],
        ["nsfwControls", setters.setNsfwControls],
      ];

      for (const [key, setter] of entries) {
        if (data[key] && typeof setter === "function") {
          await setter(data[key]);
        }
      }
    },

    validateImport(data) {
      const errors = [];
      if (!data || typeof data !== "object") {
        return { valid: false, errors: ["Data must be an object"] };
      }
      const hasSetting = (key) =>
        Object.prototype.hasOwnProperty.call(data, key);
      const isConfigObject = (value) =>
        value !== null && typeof value === "object" && !Array.isArray(value);
      const validateConfigObject = (key, label) => {
        if (hasSetting(key) && !isConfigObject(data[key])) {
          errors.push(`${label} must be an object`);
          return false;
        }
        return hasSetting(key);
      };
      const validateBoolean = (value, label) => {
        if (typeof value !== "undefined" && typeof value !== "boolean") {
          errors.push(`${label} must be boolean`);
        }
      };

      try {
        if (JSON.stringify(data).length > 5 * 1024 * 1024) {
          errors.push("Import data exceeds 5MB size limit");
        }
      } catch {
        errors.push("Import data is not serializable");
      }
      if (![2, 3].includes(data._exportVersion)) {
        errors.push("Unsupported export version");
      }
      const hasSubredditOverrides = validateConfigObject(
        "subredditOverrides",
        "Subreddit overrides"
      );
      const subredditOverrides = hasSubredditOverrides
        ? data.subredditOverrides
        : undefined;
      if (
        subredditOverrides?.whitelist &&
        !Array.isArray(subredditOverrides.whitelist)
      ) {
        errors.push("Whitelist must be an array");
      }
      if (Array.isArray(subredditOverrides?.whitelist)) {
        if (subredditOverrides.whitelist.length > 500) {
          errors.push("Whitelist exceeds 500 entry limit");
        }
        const invalid = subredditOverrides.whitelist.filter(
          (subreddit) => !/^[A-Za-z0-9_]{1,21}$/.test(subreddit)
        );
        if (invalid.length > 0) {
          errors.push(`Invalid subreddit names: ${invalid.join(", ")}`);
        }
      }
      if (
        subredditOverrides?.mutedSubreddits &&
        !Array.isArray(subredditOverrides.mutedSubreddits)
      ) {
        errors.push("Muted subreddits must be an array");
      }
      if (Array.isArray(subredditOverrides?.mutedSubreddits)) {
        if (subredditOverrides.mutedSubreddits.length > 100) {
          errors.push("Muted subreddits exceed 100 entry limit");
        }
        const invalid = subredditOverrides.mutedSubreddits.filter(
          (subreddit) => !/^[A-Za-z0-9_]{1,21}$/.test(subreddit)
        );
        if (invalid.length > 0) {
          errors.push(`Invalid muted subreddit names: ${invalid.join(", ")}`);
        }
      }
      const hasContentFiltering = validateConfigObject(
        "contentFiltering",
        "Content filtering"
      );
      const contentFiltering = hasContentFiltering
        ? data.contentFiltering
        : undefined;
      if (
        contentFiltering?.mutedKeywords &&
        !Array.isArray(contentFiltering.mutedKeywords)
      ) {
        errors.push("Muted keywords must be an array");
      }
      if (Array.isArray(contentFiltering?.mutedKeywords)) {
        if (contentFiltering.mutedKeywords.length > 200) {
          errors.push("Muted keywords exceed 200 entry limit");
        }
      }
      validateBoolean(
        contentFiltering?.caseSensitive,
        "Content filtering case-sensitive flag"
      );

      const hasNsfwRedirect = validateConfigObject(
        "nsfwRedirect",
        "NSFW redirect"
      );
      const nsfwRedirect = hasNsfwRedirect ? data.nsfwRedirect : undefined;
      if (
        nsfwRedirect &&
        typeof nsfwRedirect.enabled !== "undefined" &&
        typeof nsfwRedirect.enabled !== "boolean"
      ) {
        errors.push("NSFW redirect enabled flag must be boolean");
      }
      const hasDarkMode = validateConfigObject("darkMode", "Dark mode");
      const darkMode = hasDarkMode ? data.darkMode : undefined;
      if (
        typeof darkMode?.enabled !== "undefined" &&
        !["auto", "light", "dark"].includes(darkMode.enabled)
      ) {
        errors.push("Dark mode enabled must be auto, light, or dark");
      }

      const hasNagBlocking = validateConfigObject(
        "nagBlocking",
        "Nag blocking"
      );
      const nagBlocking = hasNagBlocking ? data.nagBlocking : undefined;
      validateBoolean(nagBlocking?.enabled, "Nag blocking enabled flag");

      const hasNsfwControls = validateConfigObject(
        "nsfwControls",
        "NSFW controls"
      );
      const nsfwControls = hasNsfwControls ? data.nsfwControls : undefined;
      validateBoolean(nsfwControls?.enabled, "NSFW controls enabled flag");
      validateBoolean(
        nsfwControls?.revealOnHover,
        "NSFW controls reveal-on-hover flag"
      );
      validateBoolean(nsfwControls?.showWarning, "NSFW controls warning flag");
      if (
        typeof nsfwControls?.visibility !== "undefined" &&
        !["show", "blur", "hide"].includes(nsfwControls.visibility)
      ) {
        errors.push("NSFW controls visibility must be show, blur, or hide");
      }
      if (
        nsfwControls?.allowedSubreddits &&
        !Array.isArray(nsfwControls.allowedSubreddits)
      ) {
        errors.push("NSFW controls allowed subreddits must be an array");
      }
      if (Array.isArray(nsfwControls?.allowedSubreddits)) {
        if (nsfwControls.allowedSubreddits.length > 100) {
          errors.push(
            "NSFW controls allowed subreddits exceed 100 entry limit"
          );
        }
        const invalid = nsfwControls.allowedSubreddits.filter(
          (subreddit) => !/^[A-Za-z0-9_]{1,21}$/.test(subreddit)
        );
        if (invalid.length > 0) {
          errors.push(
            `Invalid NSFW controls allowed subreddit names: ${invalid.join(
              ", "
            )}`
          );
        }
      }
      return { valid: errors.length === 0, errors };
    },
  };

  globalObject.StorageMigration = StorageMigration;
})();
