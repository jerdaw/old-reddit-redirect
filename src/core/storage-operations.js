"use strict";

/**
 * Local-only storage operations.
 */

(function () {
  const globalObject = typeof window !== "undefined" ? window : globalThis;
  const { DEFAULTS } = globalObject.StorageSchema;

  function handleLastError() {
    void chrome.runtime?.lastError;
  }

  function storageGet(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (result) => {
        handleLastError();
        resolve(result || {});
      });
    });
  }

  function storageSet(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, () => {
        handleLastError();
        resolve();
      });
    });
  }

  function storageRemove(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.remove(keys, () => {
        handleLastError();
        resolve();
      });
    });
  }

  function storageClear() {
    return new Promise((resolve) => {
      chrome.storage.local.clear(() => {
        handleLastError();
        resolve();
      });
    });
  }

  function size(value) {
    return new Blob([JSON.stringify(value || {})]).size;
  }

  const StorageOperations = {
    async get(key, defaultValue) {
      const result = await storageGet({ [key]: defaultValue });
      return result[key];
    },

    async set(key, value) {
      await storageSet({ [key]: value });
    },

    async remove(key) {
      await storageRemove(key);
    },

    async getAll() {
      return storageGet(null);
    },

    async clear() {
      await storageClear();
    },

    async initialize() {
      const existing = await storageGet(null);
      const missing = {};
      for (const [key, value] of Object.entries(DEFAULTS)) {
        if (!(key in existing)) {
          missing[key] = value;
        }
      }
      if (Object.keys(missing).length > 0) {
        await storageSet(missing);
      }
    },

    async getStorageUsage() {
      const localData = await storageGet(null);
      const used = size(localData);
      return {
        local: {
          used,
          limit: 5242880,
          percentage: Math.round((used / 5242880) * 100),
        },
        total: used,
      };
    },

    async getStorageHealthReport() {
      const usage = await this.getStorageUsage();
      return {
        healthy: usage.local.percentage < 90,
        usage,
        issues:
          usage.local.percentage >= 90 ? ["Local storage is nearly full"] : [],
      };
    },

    async compactStorage() {
      return { compacted: false };
    },

    async cleanupExpiredData() {
      return { removed: 0 };
    },

    async runMaintenance() {
      const [health, cleanup] = await Promise.all([
        this.getStorageHealthReport(),
        this.cleanupExpiredData(),
      ]);
      return { health, cleanup };
    },
  };

  globalObject.StorageOperations = StorageOperations;
})();
