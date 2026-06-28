import { describe, it, expect, vi } from "vitest";

const storageModule = await import("../src/core/storage.js");

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function getStorageApi() {
  return storageModule.default;
}

function mockChromeStorage(store = {}) {
  const chromeMock = {
    runtime: { lastError: null },
    storage: {
      local: {
        get: vi.fn((keys, callback) => {
          if (keys === null) {
            callback({ ...store });
            return;
          }

          const result = {};
          if (typeof keys === "object" && !Array.isArray(keys)) {
            for (const [key, defaultValue] of Object.entries(keys)) {
              result[key] = key in store ? store[key] : defaultValue;
            }
          } else {
            result[keys] = store[keys];
          }
          callback(result);
        }),
        set: vi.fn((values, callback) => {
          Object.assign(store, values);
          callback?.();
        }),
        remove: vi.fn((keys, callback) => {
          const list = Array.isArray(keys) ? keys : [keys];
          for (const key of list) {
            delete store[key];
          }
          callback?.();
        }),
        clear: vi.fn((callback) => {
          for (const key of Object.keys(store)) {
            delete store[key];
          }
          callback?.();
        }),
      },
    },
  };
  globalThis.chrome = chromeMock;
  window.chrome = chromeMock;
  return chromeMock;
}

describe("Storage API", () => {
  describe("lean schema defaults", () => {
    it("uses schema version 5", () => {
      expect(globalThis.StorageSchema.SCHEMA_VERSION).toBe(5);
    });

    it("keeps statistics to the lean counter shape", () => {
      expect(globalThis.StorageSchema.DEFAULTS.stats).toEqual({
        totalRedirects: 0,
        todayRedirects: 0,
        todayDate: getTodayDate(),
        lastRedirect: null,
      });
    });

    it("keeps dark mode to auto, light, and dark", () => {
      const allowed = ["auto", "light", "dark"];
      expect(allowed).toContain(
        globalThis.StorageSchema.DEFAULTS.darkMode.enabled
      );
      expect(allowed).not.toContain("oled");
      expect(allowed).not.toContain("high-contrast");
    });

    it("does not include removed feature families or router/privacy settings", () => {
      const defaults = globalThis.StorageSchema.DEFAULTS;

      expect(defaults.frontend).toBeUndefined();
      expect(defaults.privacy).toBeUndefined();
      expect(defaults.sync).toBeUndefined();
      expect(defaults.ui).toBeUndefined();
      expect(defaults.commentEnhancements).toBeUndefined();
      expect(defaults.readingHistory).toBeUndefined();
      expect(defaults.userTags).toBeUndefined();
      expect(defaults.keyboardShortcuts).toBeUndefined();
      expect(defaults.layoutPresets).toBeUndefined();
      expect(defaults.sortPreferences).toBeUndefined();
      expect(defaults.scrollPositions).toBeUndefined();
      expect(defaults.mutedUsers).toBeUndefined();
    });
  });

  describe("NSFW controls storage normalization", () => {
    it("normalizes invalid NSFW control values at the write boundary", async () => {
      const store = {};
      mockChromeStorage(store);

      await getStorageApi().setNsfwControls({
        enabled: "yes",
        visibility: "dim",
        blurIntensity: 100,
        revealOnHover: "no",
        showWarning: 0,
        allowedSubreddits: ["/r/Zed", " Art ", "art", "", "r/Pics"],
      });

      expect(store.nsfwControls).toEqual({
        enabled: false,
        visibility: "show",
        blurIntensity: 20,
        revealOnHover: true,
        showWarning: true,
        allowedSubreddits: ["art", "pics", "zed"],
      });
    });

    it("preserves valid NSFW control values and false booleans", async () => {
      const store = {};
      mockChromeStorage(store);

      await getStorageApi().setNsfwControls({
        enabled: true,
        visibility: "hide",
        blurIntensity: "12",
        revealOnHover: false,
        showWarning: false,
        allowedSubreddits: ["Gaming", "r/pics"],
      });

      expect(store.nsfwControls).toEqual({
        enabled: true,
        visibility: "hide",
        blurIntensity: 12,
        revealOnHover: false,
        showWarning: false,
        allowedSubreddits: ["gaming", "pics"],
      });
    });

    it("clamps low blur intensity and caps allowed subreddits", async () => {
      const store = {};
      mockChromeStorage(store);

      await getStorageApi().setNsfwControls({
        blurIntensity: 2,
        allowedSubreddits: Array.from(
          { length: 105 },
          (_, index) => `Sub${String(index).padStart(3, "0")}`
        ),
      });

      expect(store.nsfwControls.blurIntensity).toBe(5);
      expect(store.nsfwControls.allowedSubreddits).toHaveLength(100);
      expect(store.nsfwControls.allowedSubreddits[0]).toBe("sub000");
      expect(store.nsfwControls.allowedSubreddits[99]).toBe("sub099");
    });

    it("returns normalized NSFW controls from stored data", async () => {
      const store = {
        nsfwControls: {
          enabled: true,
          visibility: "unknown",
          blurIntensity: "15",
          revealOnHover: false,
          showWarning: "yes",
          allowedSubreddits: ["r/Art", "art", "Pics"],
        },
      };
      mockChromeStorage(store);

      await expect(getStorageApi().getNsfwControls()).resolves.toEqual({
        enabled: true,
        visibility: "show",
        blurIntensity: 15,
        revealOnHover: false,
        showWarning: true,
        allowedSubreddits: ["art", "pics"],
      });
    });
  });

  describe("validateImport", () => {
    it("accepts valid lean import data", () => {
      const result = globalThis.StorageMigration.validateImport({
        _exportVersion: 3,
        subredditOverrides: {
          whitelist: ["programming"],
          mutedSubreddits: ["pics"],
        },
        nsfwRedirect: { enabled: true },
        darkMode: { enabled: "dark" },
        nagBlocking: { enabled: true },
        contentFiltering: {
          mutedKeywords: ["spoiler"],
          caseSensitive: false,
        },
        nsfwControls: {
          enabled: true,
          visibility: "blur",
          blurIntensity: 10,
          revealOnHover: true,
          showWarning: true,
          allowedSubreddits: ["art"],
        },
      });

      expect(result).toEqual({ valid: true, errors: [] });
    });

    it("rejects non-object data", () => {
      const result = globalThis.StorageMigration.validateImport(null);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Data must be an object");
    });

    it("rejects unsupported export versions", () => {
      const result = globalThis.StorageMigration.validateImport({
        _exportVersion: 99,
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Unsupported export version");
    });

    it("rejects invalid subreddit lists", () => {
      const result = globalThis.StorageMigration.validateImport({
        _exportVersion: 3,
        subredditOverrides: {
          whitelist: ["valid", "invalid name!"],
        },
      });

      expect(result.valid).toBe(false);
      expect(
        result.errors.some((error) => error.includes("Invalid subreddit names"))
      ).toBe(true);
    });

    it("rejects oversized keyword lists", () => {
      const result = globalThis.StorageMigration.validateImport({
        _exportVersion: 3,
        contentFiltering: {
          mutedKeywords: Array.from(
            { length: 201 },
            (_, index) => `kw${index}`
          ),
        },
      });

      expect(result.valid).toBe(false);
      expect(
        result.errors.some((error) => error.includes("200 entry limit"))
      ).toBe(true);
    });

    it("rejects invalid NSFW redirect flags", () => {
      const result = globalThis.StorageMigration.validateImport({
        _exportVersion: 3,
        nsfwRedirect: { enabled: "yes" },
      });

      expect(result.valid).toBe(false);
      expect(
        result.errors.some((error) =>
          error.includes("NSFW redirect enabled flag")
        )
      ).toBe(true);
    });

    it("rejects retained settings that are not objects", () => {
      const result = globalThis.StorageMigration.validateImport({
        _exportVersion: 3,
        subredditOverrides: [],
        nsfwRedirect: "enabled",
        darkMode: "dark",
        nagBlocking: null,
        contentFiltering: "spoiler",
        nsfwControls: "blur",
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          "Subreddit overrides must be an object",
          "NSFW redirect must be an object",
          "Dark mode must be an object",
          "Nag blocking must be an object",
          "Content filtering must be an object",
          "NSFW controls must be an object",
        ])
      );
    });

    it("rejects invalid retained setting values", () => {
      const result = globalThis.StorageMigration.validateImport({
        _exportVersion: 3,
        darkMode: { enabled: "oled" },
        nagBlocking: { enabled: "yes" },
        contentFiltering: {
          mutedKeywords: ["spoiler"],
          caseSensitive: "false",
        },
        nsfwControls: {
          enabled: "yes",
          visibility: "dim",
          revealOnHover: "sometimes",
          showWarning: 1,
          allowedSubreddits: ["valid", "bad-name"],
        },
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          "Dark mode enabled must be auto, light, or dark",
          "Nag blocking enabled flag must be boolean",
          "Content filtering case-sensitive flag must be boolean",
          "NSFW controls enabled flag must be boolean",
          "NSFW controls reveal-on-hover flag must be boolean",
          "NSFW controls warning flag must be boolean",
          "NSFW controls visibility must be show, blur, or hide",
        ])
      );
      expect(
        result.errors.some((error) =>
          error.includes("Invalid NSFW controls allowed subreddit names")
        )
      ).toBe(true);
    });

    it("rejects oversized NSFW controls allowlists", () => {
      const result = globalThis.StorageMigration.validateImport({
        _exportVersion: 3,
        nsfwControls: {
          allowedSubreddits: Array.from(
            { length: 101 },
            (_, index) => `sub${index}`
          ),
        },
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain(
        "NSFW controls allowed subreddits exceed 100 entry limit"
      );
    });
  });

  describe("exportSettings", () => {
    it("exports retained settings and excludes counters", async () => {
      const originalChrome = globalThis.chrome;
      globalThis.chrome = {
        runtime: {
          getManifest: () => ({ version: "19.1.0" }),
        },
      };

      try {
        const exportData = await globalThis.StorageMigration.exportSettings(
          async () => ({
            stats: { totalRedirects: 42 },
            subredditOverrides: { whitelist: ["programming"] },
            nsfwRedirect: { enabled: true },
            darkMode: { enabled: "dark" },
            nagBlocking: { enabled: true },
            contentFiltering: { mutedKeywords: ["spoiler"] },
            nsfwControls: {
              enabled: true,
              visibility: "blur",
              allowedSubreddits: ["art"],
            },
            commentEnhancements: { colorCodedComments: true },
            readingHistory: { enabled: true },
            userTags: { enabled: true },
            keyboardShortcuts: { enabled: true },
          })
        );

        expect(exportData._exportVersion).toBe(3);
        expect(exportData.stats).toBeUndefined();
        expect(exportData.frontend).toBeUndefined();
        expect(exportData.privacy).toBeUndefined();
        expect(exportData.commentEnhancements).toBeUndefined();
        expect(exportData.readingHistory).toBeUndefined();
        expect(exportData.userTags).toBeUndefined();
        expect(exportData.keyboardShortcuts).toBeUndefined();
        expect(exportData.nsfwRedirect).toEqual({ enabled: true });
        expect(exportData.nsfwControls).toEqual({
          enabled: true,
          visibility: "blur",
          allowedSubreddits: ["art"],
        });
      } finally {
        globalThis.chrome = originalChrome;
      }
    });
  });

  describe("importSettings", () => {
    it("routes retained settings through their setters", async () => {
      const setters = {
        setSubredditOverrides: vi.fn(async () => {}),
        setNsfwRedirect: vi.fn(async () => {}),
        setDarkMode: vi.fn(async () => {}),
        setNagBlocking: vi.fn(async () => {}),
        setContentFiltering: vi.fn(async () => {}),
        setNsfwControls: vi.fn(async () => {}),
      };

      await globalThis.StorageMigration.importSettings(
        {
          _exportVersion: 3,
          subredditOverrides: { whitelist: ["programming"] },
          nsfwRedirect: { enabled: true },
          darkMode: { enabled: "dark" },
          nagBlocking: { enabled: true },
          contentFiltering: { mutedKeywords: ["spoiler"] },
          nsfwControls: { enabled: true, visibility: "blur" },
        },
        setters
      );

      expect(setters.setNsfwRedirect).toHaveBeenCalledWith({ enabled: true });
      expect(setters.setContentFiltering).toHaveBeenCalledWith({
        mutedKeywords: ["spoiler"],
      });
      expect(setters.setNsfwControls).toHaveBeenCalledWith({
        enabled: true,
        visibility: "blur",
      });
    });

    it("round-trips retained exported settings through lean setters", async () => {
      const originalChrome = globalThis.chrome;
      globalThis.chrome = {
        runtime: {
          getManifest: () => ({ version: "19.1.0" }),
        },
      };
      const retainedSettings = {
        subredditOverrides: {
          whitelist: ["programming"],
          mutedSubreddits: ["pics"],
        },
        nsfwRedirect: { enabled: true },
        darkMode: { enabled: "dark" },
        nagBlocking: { enabled: false },
        contentFiltering: {
          mutedKeywords: ["spoiler"],
          caseSensitive: true,
        },
        nsfwControls: {
          enabled: true,
          visibility: "hide",
          blurIntensity: 12,
          revealOnHover: false,
          showWarning: false,
          allowedSubreddits: ["art"],
        },
      };
      const imported = {};
      const setters = {
        setSubredditOverrides: vi.fn(async (value) => {
          imported.subredditOverrides = value;
        }),
        setNsfwRedirect: vi.fn(async (value) => {
          imported.nsfwRedirect = value;
        }),
        setDarkMode: vi.fn(async (value) => {
          imported.darkMode = value;
        }),
        setNagBlocking: vi.fn(async (value) => {
          imported.nagBlocking = value;
        }),
        setContentFiltering: vi.fn(async (value) => {
          imported.contentFiltering = value;
        }),
        setNsfwControls: vi.fn(async (value) => {
          imported.nsfwControls = value;
        }),
      };

      try {
        const exportData = await globalThis.StorageMigration.exportSettings(
          async () => ({
            ...retainedSettings,
            stats: { totalRedirects: 99 },
            frontend: { provider: "new" },
            privacy: { rewriteReferrers: true },
          })
        );

        await globalThis.StorageMigration.importSettings(exportData, setters);

        expect(imported).toEqual(retainedSettings);
        expect(setters.setSubredditOverrides).toHaveBeenCalledTimes(1);
        expect(setters.setNsfwRedirect).toHaveBeenCalledTimes(1);
        expect(setters.setDarkMode).toHaveBeenCalledTimes(1);
        expect(setters.setNagBlocking).toHaveBeenCalledTimes(1);
        expect(setters.setContentFiltering).toHaveBeenCalledTimes(1);
        expect(setters.setNsfwControls).toHaveBeenCalledTimes(1);
        expect(exportData.stats).toBeUndefined();
        expect(exportData.frontend).toBeUndefined();
        expect(exportData.privacy).toBeUndefined();
      } finally {
        globalThis.chrome = originalChrome;
      }
    });

    it("does not call setters when import validation fails", async () => {
      const existingStorage = {
        darkMode: { enabled: "dark" },
        nagBlocking: { enabled: true },
      };
      const setters = {
        setSubredditOverrides: vi.fn(async (value) => {
          existingStorage.subredditOverrides = value;
        }),
        setNsfwRedirect: vi.fn(async (value) => {
          existingStorage.nsfwRedirect = value;
        }),
        setDarkMode: vi.fn(async (value) => {
          existingStorage.darkMode = value;
        }),
        setNagBlocking: vi.fn(async (value) => {
          existingStorage.nagBlocking = value;
        }),
        setContentFiltering: vi.fn(async (value) => {
          existingStorage.contentFiltering = value;
        }),
        setNsfwControls: vi.fn(async (value) => {
          existingStorage.nsfwControls = value;
        }),
      };

      await expect(
        globalThis.StorageMigration.importSettings(
          {
            _exportVersion: 3,
            darkMode: { enabled: "oled" },
            nsfwControls: { allowedSubreddits: Array(101).fill("art") },
          },
          setters
        )
      ).rejects.toThrow("Invalid import");

      expect(existingStorage).toEqual({
        darkMode: { enabled: "dark" },
        nagBlocking: { enabled: true },
      });
      for (const setter of Object.values(setters)) {
        expect(setter).not.toHaveBeenCalled();
      }
    });
  });
});
