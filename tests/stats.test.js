import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let localStore;

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function executeClassicScript(relativePath) {
  const script = fs.readFileSync(
    path.join(__dirname, "..", relativePath),
    "utf8"
  );
  new Function(script)();
}

function createStorageArea(store) {
  return {
    get: vi.fn((keys, callback) => {
      if (keys === null) {
        callback({ ...store });
        return;
      }

      const result = {};
      if (Array.isArray(keys)) {
        for (const key of keys) {
          result[key] = store[key];
        }
      } else if (typeof keys === "object") {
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
      const keyList = Array.isArray(keys) ? keys : [keys];
      for (const key of keyList) {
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
  };
}

function loadStorageApi() {
  delete globalThis.Storage;
  delete window.Storage;
  executeClassicScript("src/core/storage.js");
  return globalThis.Storage || window.Storage;
}

describe("Lean redirect statistics", () => {
  beforeEach(() => {
    localStore = {};
    globalThis.chrome = {
      runtime: {
        lastError: null,
        getManifest: () => ({ version: "19.1.0" }),
      },
      storage: {
        local: createStorageArea(localStore),
        sync: createStorageArea({}),
      },
    };
    window.chrome = globalThis.chrome;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses lean counter defaults", async () => {
    vi.setSystemTime(new Date("2026-06-28T12:00:00.000Z"));
    const Storage = loadStorageApi();

    await expect(Storage.getStats()).resolves.toEqual({
      totalRedirects: 0,
      todayRedirects: 0,
      todayDate: "2026-06-28",
      lastRedirect: null,
    });
  });

  it("keeps statistics to the retained counter fields only", () => {
    const fields = Object.keys(globalThis.StorageSchema.DEFAULTS.stats).sort();

    expect(fields).toEqual([
      "lastRedirect",
      "todayDate",
      "todayRedirects",
      "totalRedirects",
    ]);
    expect(globalThis.StorageSchema.DEFAULTS.stats.history).toBeUndefined();
    expect(
      globalThis.StorageSchema.DEFAULTS.stats.perSubreddit
    ).toBeUndefined();
    expect(globalThis.StorageSchema.DEFAULTS.stats.trend).toBeUndefined();
  });

  it("normalizes malformed stored counters", async () => {
    vi.setSystemTime(new Date("2026-06-28T12:00:00.000Z"));
    localStore.stats = {
      totalRedirects: "5",
      todayRedirects: null,
      todayDate: "2026-06-28",
      lastRedirect: "",
    };
    const Storage = loadStorageApi();

    await expect(Storage.getStats()).resolves.toEqual({
      totalRedirects: 0,
      todayRedirects: 0,
      todayDate: "2026-06-28",
      lastRedirect: null,
    });
  });

  it("resets only today's counter when the stored day rolls over", async () => {
    vi.setSystemTime(new Date("2026-06-28T12:00:00.000Z"));
    localStore.stats = {
      totalRedirects: 12,
      todayRedirects: 4,
      todayDate: "2026-06-27",
      lastRedirect: "2026-06-27T23:59:00.000Z",
    };
    const Storage = loadStorageApi();

    await expect(Storage.getStats()).resolves.toEqual({
      totalRedirects: 12,
      todayRedirects: 0,
      todayDate: "2026-06-28",
      lastRedirect: "2026-06-27T23:59:00.000Z",
    });
    expect(localStore.stats.todayRedirects).toBe(0);
    expect(localStore.stats.totalRedirects).toBe(12);
  });

  it("increments total and daily counters and records the last redirect time", async () => {
    vi.setSystemTime(new Date("2026-06-28T12:34:56.000Z"));
    localStore.stats = {
      totalRedirects: 2,
      todayRedirects: 1,
      todayDate: "2026-06-28",
      lastRedirect: "2026-06-28T10:00:00.000Z",
    };
    const Storage = loadStorageApi();

    await Storage.incrementRedirectCount();

    expect(localStore.stats).toEqual({
      totalRedirects: 3,
      todayRedirects: 2,
      todayDate: "2026-06-28",
      lastRedirect: "2026-06-28T12:34:56.000Z",
    });
  });

  it("clears counters back to lean defaults for the current day", async () => {
    vi.setSystemTime(new Date("2026-06-28T12:00:00.000Z"));
    localStore.stats = {
      totalRedirects: 99,
      todayRedirects: 7,
      todayDate: "2026-06-28",
      lastRedirect: "2026-06-28T11:00:00.000Z",
    };
    const Storage = loadStorageApi();

    await Storage.clearStats();

    expect(localStore.stats).toEqual({
      ...globalThis.StorageSchema.DEFAULTS.stats,
      todayDate: getTodayDate(),
    });
  });
});
