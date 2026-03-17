import { describe, it, expect, vi, beforeEach } from "vitest";

describe("Storage Migration", () => {
  beforeEach(() => {
    global.chrome = {
      declarativeNetRequest: {
        getEnabledRulesets: vi.fn((callback) => callback(["ruleset_1"])),
      },
      runtime: {
        lastError: null,
      },
    };
  });

  it("removes deprecated experiment and i18n keys when upgrading schema", async () => {
    const remove = vi.fn(() => Promise.resolve());
    const set = vi.fn(() => Promise.resolve());
    const initialize = vi.fn(() => Promise.resolve());

    await globalThis.StorageMigration.migrateFromLegacy(
      () =>
        Promise.resolve({
          _schemaVersion: 3,
          community: { subscriptions: [{ id: "1" }] },
          discovery: { enabled: true },
          i18n: { languageOverride: "en" },
          ui: { showNotifications: true },
        }),
      set,
      remove,
      initialize
    );

    expect(remove).toHaveBeenCalledWith(["i18n", "discovery", "community"]);
    expect(set).toHaveBeenCalledWith(
      "_schemaVersion",
      globalThis.StorageSchema.SCHEMA_VERSION
    );
    expect(initialize).not.toHaveBeenCalled();
  });
});
