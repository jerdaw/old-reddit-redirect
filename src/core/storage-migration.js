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
      if (
        data.subredditOverrides?.whitelist &&
        !Array.isArray(data.subredditOverrides.whitelist)
      ) {
        errors.push("Whitelist must be an array");
      }
      if (Array.isArray(data.subredditOverrides?.whitelist)) {
        if (data.subredditOverrides.whitelist.length > 500) {
          errors.push("Whitelist exceeds 500 entry limit");
        }
        const invalid = data.subredditOverrides.whitelist.filter(
          (subreddit) => !/^[A-Za-z0-9_]{1,21}$/.test(subreddit)
        );
        if (invalid.length > 0) {
          errors.push(`Invalid subreddit names: ${invalid.join(", ")}`);
        }
      }
      if (
        data.subredditOverrides?.mutedSubreddits &&
        !Array.isArray(data.subredditOverrides.mutedSubreddits)
      ) {
        errors.push("Muted subreddits must be an array");
      }
      if (Array.isArray(data.subredditOverrides?.mutedSubreddits)) {
        if (data.subredditOverrides.mutedSubreddits.length > 100) {
          errors.push("Muted subreddits exceed 100 entry limit");
        }
        const invalid = data.subredditOverrides.mutedSubreddits.filter(
          (subreddit) => !/^[A-Za-z0-9_]{1,21}$/.test(subreddit)
        );
        if (invalid.length > 0) {
          errors.push(`Invalid muted subreddit names: ${invalid.join(", ")}`);
        }
      }
      if (
        data.contentFiltering?.mutedKeywords &&
        !Array.isArray(data.contentFiltering.mutedKeywords)
      ) {
        errors.push("Muted keywords must be an array");
      }
      if (Array.isArray(data.contentFiltering?.mutedKeywords)) {
        if (data.contentFiltering.mutedKeywords.length > 200) {
          errors.push("Muted keywords exceed 200 entry limit");
        }
      }
      if (
        data.nsfwRedirect &&
        typeof data.nsfwRedirect.enabled !== "undefined" &&
        typeof data.nsfwRedirect.enabled !== "boolean"
      ) {
        errors.push("NSFW redirect enabled flag must be boolean");
      }
      return { valid: errors.length === 0, errors };
    },
  };

  globalObject.StorageMigration = StorageMigration;
})();
