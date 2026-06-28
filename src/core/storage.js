"use strict";

/**
 * Lean-core storage API.
 */

(function () {
  const globalObject =
    typeof globalThis !== "undefined" && globalThis.StorageSchema
      ? globalThis
      : typeof window !== "undefined"
        ? window
        : globalThis;

  if (
    !globalObject.StorageSchema ||
    !globalObject.StorageOperations ||
    !globalObject.StorageMigration
  ) {
    throw new Error("Storage dependencies are not loaded");
  }

  const { DEFAULTS } = globalObject.StorageSchema;
  const StorageOps = globalObject.StorageOperations;
  const StorageMig = globalObject.StorageMigration;

  function today() {
    return new Date().toISOString().split("T")[0];
  }

  function normalizeSubreddit(subreddit) {
    return String(subreddit || "")
      .trim()
      .toLowerCase()
      .replace(/^\/?r\//, "");
  }

  function normalizeKeyword(keyword) {
    return String(keyword || "").trim();
  }

  const VALID_NSFW_VISIBILITY = new Set(["show", "blur", "hide"]);
  const MIN_NSFW_BLUR_INTENSITY = 5;
  const MAX_NSFW_BLUR_INTENSITY = 20;

  function normalizeBoolean(value, fallback) {
    return typeof value === "boolean" ? value : fallback;
  }

  function normalizeNsfwBlurIntensity(value) {
    if (typeof value === "string" && value.trim() === "") {
      return DEFAULTS.nsfwControls.blurIntensity;
    }
    if (typeof value !== "number" && typeof value !== "string") {
      return DEFAULTS.nsfwControls.blurIntensity;
    }

    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return DEFAULTS.nsfwControls.blurIntensity;
    }

    return Math.min(
      MAX_NSFW_BLUR_INTENSITY,
      Math.max(MIN_NSFW_BLUR_INTENSITY, Math.round(numeric))
    );
  }

  function normalizeSubredditList(values, maxEntries) {
    if (!Array.isArray(values)) {
      return [];
    }

    return [...new Set(values.map(normalizeSubreddit).filter(Boolean))]
      .sort()
      .slice(0, maxEntries);
  }

  function normalizeNsfwControls(config) {
    const defaults = DEFAULTS.nsfwControls;
    return {
      enabled: normalizeBoolean(config?.enabled, defaults.enabled),
      visibility: VALID_NSFW_VISIBILITY.has(config?.visibility)
        ? config.visibility
        : defaults.visibility,
      blurIntensity: normalizeNsfwBlurIntensity(config?.blurIntensity),
      revealOnHover: normalizeBoolean(
        config?.revealOnHover,
        defaults.revealOnHover
      ),
      showWarning: normalizeBoolean(config?.showWarning, defaults.showWarning),
      allowedSubreddits: normalizeSubredditList(config?.allowedSubreddits, 100),
    };
  }

  const Storage = {
    get: (...args) => StorageOps.get(...args),
    set: (...args) => StorageOps.set(...args),
    remove: (...args) => StorageOps.remove(...args),
    getAll: (...args) => StorageOps.getAll(...args),
    clear: (...args) => StorageOps.clear(...args),
    initialize: (...args) => StorageOps.initialize(...args),

    async getEnabled() {
      return this.get("enabled", DEFAULTS.enabled);
    },

    async setEnabled(enabled) {
      return this.set("enabled", enabled === true);
    },

    async getStats() {
      const raw = await this.get("stats", DEFAULTS.stats);
      const currentDate = today();
      const stats = {
        totalRedirects:
          typeof raw?.totalRedirects === "number" ? raw.totalRedirects : 0,
        todayRedirects:
          typeof raw?.todayRedirects === "number" ? raw.todayRedirects : 0,
        todayDate: raw?.todayDate || currentDate,
        lastRedirect: raw?.lastRedirect || null,
      };

      if (stats.todayDate !== currentDate) {
        stats.todayDate = currentDate;
        stats.todayRedirects = 0;
        await this.set("stats", stats);
      }

      return stats;
    },

    async incrementRedirectCount() {
      const stats = await this.getStats();
      stats.totalRedirects += 1;
      stats.todayRedirects += 1;
      stats.todayDate = today();
      stats.lastRedirect = new Date().toISOString();
      await this.set("stats", stats);
    },

    async clearStats() {
      await this.set("stats", { ...DEFAULTS.stats, todayDate: today() });
    },

    async getTemporaryDisable() {
      return {
        ...DEFAULTS.temporaryDisable,
        ...(await this.get("temporaryDisable", DEFAULTS.temporaryDisable)),
      };
    },

    async setTemporaryDisable(config) {
      await this.set("temporaryDisable", {
        ...DEFAULTS.temporaryDisable,
        ...config,
      });
    },

    async getSubredditOverrides() {
      return {
        ...DEFAULTS.subredditOverrides,
        ...(await this.get("subredditOverrides", DEFAULTS.subredditOverrides)),
      };
    },

    async setSubredditOverrides(overrides) {
      const clean = {
        whitelist: Array.isArray(overrides?.whitelist)
          ? overrides.whitelist.map(normalizeSubreddit).filter(Boolean)
          : [],
        mutedSubreddits: Array.isArray(overrides?.mutedSubreddits)
          ? overrides.mutedSubreddits.map(normalizeSubreddit).filter(Boolean)
          : [],
      };
      clean.whitelist = [...new Set(clean.whitelist)].sort();
      clean.mutedSubreddits = [...new Set(clean.mutedSubreddits)]
        .slice(0, 100)
        .sort();
      await this.set("subredditOverrides", clean);
    },

    async addMutedSubreddit(subreddit) {
      const overrides = await this.getSubredditOverrides();
      const normalized = normalizeSubreddit(subreddit);
      if (normalized && !overrides.mutedSubreddits.includes(normalized)) {
        overrides.mutedSubreddits.push(normalized);
        await this.setSubredditOverrides(overrides);
      }
    },

    async removeMutedSubreddit(subreddit) {
      const normalized = normalizeSubreddit(subreddit);
      const overrides = await this.getSubredditOverrides();
      overrides.mutedSubreddits = overrides.mutedSubreddits.filter(
        (item) => item !== normalized
      );
      await this.setSubredditOverrides(overrides);
    },

    async getNsfwRedirect() {
      return {
        ...DEFAULTS.nsfwRedirect,
        ...(await this.get("nsfwRedirect", DEFAULTS.nsfwRedirect)),
      };
    },

    async setNsfwRedirect(config) {
      await this.set("nsfwRedirect", { enabled: config?.enabled === true });
    },

    async isNsfwRedirectEnabled() {
      return (await this.getNsfwRedirect()).enabled === true;
    },

    async getContentFiltering() {
      return {
        ...DEFAULTS.contentFiltering,
        ...(await this.get("contentFiltering", DEFAULTS.contentFiltering)),
      };
    },

    async setContentFiltering(config) {
      const clean = {
        mutedKeywords: Array.isArray(config?.mutedKeywords)
          ? config.mutedKeywords
              .map(normalizeKeyword)
              .filter(Boolean)
              .slice(0, 200)
          : [],
        caseSensitive: config?.caseSensitive === true,
      };
      clean.mutedKeywords = [...new Set(clean.mutedKeywords)];
      await this.set("contentFiltering", clean);
    },

    async addMutedKeyword(keyword) {
      const normalized = normalizeKeyword(keyword);
      if (!normalized) return;
      const filtering = await this.getContentFiltering();
      if (!filtering.mutedKeywords.includes(normalized)) {
        filtering.mutedKeywords.push(normalized);
        await this.setContentFiltering(filtering);
      }
    },

    async removeMutedKeyword(keyword) {
      const filtering = await this.getContentFiltering();
      filtering.mutedKeywords = filtering.mutedKeywords.filter(
        (item) => item !== keyword
      );
      await this.setContentFiltering(filtering);
    },

    async getDarkMode() {
      const config = {
        ...DEFAULTS.darkMode,
        ...(await this.get("darkMode", DEFAULTS.darkMode)),
      };
      if (!["auto", "light", "dark"].includes(config.enabled)) {
        config.enabled = "auto";
      }
      return config;
    },

    async setDarkMode(config) {
      const enabled = ["auto", "light", "dark"].includes(config?.enabled)
        ? config.enabled
        : "auto";
      await this.set("darkMode", { enabled });
    },

    async getNagBlocking() {
      return {
        ...DEFAULTS.nagBlocking,
        ...(await this.get("nagBlocking", DEFAULTS.nagBlocking)),
      };
    },

    async setNagBlocking(config) {
      await this.set("nagBlocking", { enabled: config?.enabled !== false });
    },

    async getNsfwControls() {
      return normalizeNsfwControls({
        ...DEFAULTS.nsfwControls,
        ...(await this.get("nsfwControls", DEFAULTS.nsfwControls)),
      });
    },

    async setNsfwControls(config) {
      await this.set("nsfwControls", normalizeNsfwControls(config));
    },

    async getNsfwAllowedSubreddits() {
      return (await this.getNsfwControls()).allowedSubreddits || [];
    },

    async addNsfwAllowedSubreddit(subreddit) {
      const config = await this.getNsfwControls();
      const normalized = normalizeSubreddit(subreddit);
      if (normalized && !config.allowedSubreddits.includes(normalized)) {
        config.allowedSubreddits.push(normalized);
        config.allowedSubreddits = config.allowedSubreddits
          .slice(0, 100)
          .sort();
        await this.setNsfwControls(config);
      }
    },

    async removeNsfwAllowedSubreddit(subreddit) {
      const config = await this.getNsfwControls();
      const normalized = normalizeSubreddit(subreddit);
      config.allowedSubreddits = (config.allowedSubreddits || []).filter(
        (item) => item !== normalized
      );
      await this.setNsfwControls(config);
    },

    async clearNsfwAllowedSubreddits() {
      const config = await this.getNsfwControls();
      config.allowedSubreddits = [];
      await this.setNsfwControls(config);
    },

    getStorageUsage: (...args) => StorageOps.getStorageUsage(...args),
    getStorageHealthReport: (...args) =>
      StorageOps.getStorageHealthReport(...args),
    cleanupExpiredData: (...args) => StorageOps.cleanupExpiredData(...args),
    compactStorage: (...args) => StorageOps.compactStorage(...args),
    runMaintenance: (...args) => StorageOps.runMaintenance(...args),

    async migrateFromLegacy() {
      return StorageMig.migrateFromLegacy(
        this.getAll.bind(this),
        this.set.bind(this),
        this.remove.bind(this),
        this.initialize.bind(this)
      );
    },

    async exportSettings() {
      return StorageMig.exportSettings(this.getAll.bind(this));
    },

    async importSettings(data) {
      return StorageMig.importSettings(data, {
        setSubredditOverrides: this.setSubredditOverrides.bind(this),
        setNsfwRedirect: this.setNsfwRedirect.bind(this),
        setDarkMode: this.setDarkMode.bind(this),
        setNagBlocking: this.setNagBlocking.bind(this),
        setContentFiltering: this.setContentFiltering.bind(this),
        setNsfwControls: this.setNsfwControls.bind(this),
      });
    },

    validateImport: (...args) => StorageMig.validateImport(...args),
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = Storage;
  } else {
    globalObject.Storage = Storage;
  }
})();
