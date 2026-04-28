import { describe, it, expect, vi, beforeEach } from "vitest";

describe("Storage Migration", () => {
  let localStore;
  let syncStore;

  beforeEach(() => {
    localStore = {};
    syncStore = {};

    global.chrome = {
      declarativeNetRequest: {
        getEnabledRulesets: vi.fn((callback) => callback(["ruleset_1"])),
      },
      runtime: {
        lastError: null,
        getManifest: () => ({ version: "19.1.0" }),
      },
      storage: {
        local: {
          clear: vi.fn((callback) => {
            localStore = {};
            callback?.();
          }),
          set: vi.fn((data, callback) => {
            Object.assign(localStore, data);
            callback?.();
          }),
        },
        sync: {
          clear: vi.fn((callback) => {
            syncStore = {};
            callback?.();
          }),
          set: vi.fn((data, callback) => {
            Object.assign(syncStore, data);
            callback?.();
          }),
        },
      },
    };
  });

  it("resets legacy settings to schema v5 defaults and preserves onboarding state", async () => {
    const set = vi.fn(() => Promise.resolve());
    const remove = vi.fn(() => Promise.resolve());
    const initialize = vi.fn(() => Promise.resolve());

    await globalThis.StorageMigration.migrateFromLegacy(
      () =>
        Promise.resolve({
          _schemaVersion: 4,
          onboardingComplete: true,
          commentEnhancements: { colorCodedComments: true },
          readingHistory: { enabled: true },
          userTags: { enabled: true },
          keyboardShortcuts: { enabled: true },
          stats: { totalRedirects: 500 },
        }),
      set,
      remove,
      initialize
    );

    expect(chrome.storage.local.clear).toHaveBeenCalled();
    expect(chrome.storage.sync.clear).toHaveBeenCalled();
    expect(localStore._schemaVersion).toBe(5);
    expect(localStore.onboardingComplete).toBe(true);
    expect(localStore.commentEnhancements).toBeUndefined();
    expect(localStore.readingHistory).toBeUndefined();
    expect(localStore.userTags).toBeUndefined();
    expect(localStore.keyboardShortcuts).toBeUndefined();
    expect(localStore.stats).toMatchObject({
      totalRedirects: 0,
      todayRedirects: 0,
      lastRedirect: null,
    });
    expect(set).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(initialize).not.toHaveBeenCalled();
  });
});
