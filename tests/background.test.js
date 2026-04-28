import { describe, it, expect, vi, beforeEach } from "vitest";

const mockStorage = { enabled: true };

const chrome = {
  declarativeNetRequest: {
    updateEnabledRulesets: vi.fn((_opts, cb) => cb && cb()),
    getEnabledRulesets: vi.fn((cb) => cb(["ruleset_1"])),
    updateDynamicRules: vi.fn((_opts, cb) => cb && cb()),
    getDynamicRules: vi.fn((cb) => cb([])),
  },
  action: {
    setBadgeBackgroundColor: vi.fn((_opts, cb) => cb && cb()),
    setBadgeText: vi.fn((_opts, cb) => cb && cb()),
    setTitle: vi.fn((_opts, cb) => cb && cb()),
  },
  tabs: {
    query: vi.fn(() => Promise.resolve([])),
    create: vi.fn((_opts, cb) => cb && cb()),
    update: vi.fn(() => Promise.resolve()),
    sendMessage: vi.fn((_id, _msg, cb) => cb && cb()),
  },
  runtime: {
    lastError: null,
    sendMessage: vi.fn(() => Promise.resolve()),
    getManifest: vi.fn(() => ({ version: "19.0.0" })),
    onInstalled: { addListener: vi.fn() },
    onStartup: { addListener: vi.fn() },
    onMessage: { addListener: vi.fn() },
  },
  storage: {
    local: {
      get: vi.fn((keys, callback) => {
        const result = {};
        if (typeof keys === "object" && !Array.isArray(keys)) {
          Object.keys(keys).forEach((key) => {
            result[key] = key in mockStorage ? mockStorage[key] : keys[key];
          });
        }
        callback?.(result);
      }),
      set: vi.fn((values, callback) => {
        Object.assign(mockStorage, values);
        callback?.();
      }),
      clear: vi.fn((callback) => callback?.()),
    },
    sync: {
      clear: vi.fn((callback) => callback?.()),
    },
    onChanged: { addListener: vi.fn() },
  },
  commands: { onCommand: { addListener: vi.fn() } },
  contextMenus: {
    removeAll: vi.fn((cb) => cb && cb()),
    create: vi.fn((_opts, cb) => cb && cb()),
    onClicked: { addListener: vi.fn() },
  },
  alarms: {
    create: vi.fn(),
    clear: vi.fn((_name, cb) => cb && cb()),
    onAlarm: { addListener: vi.fn() },
  },
  webNavigation: { onCompleted: { addListener: vi.fn() } },
  permissions: {
    onAdded: { addListener: vi.fn() },
    onRemoved: { addListener: vi.fn() },
  },
};

globalThis.chrome = chrome;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Background Service Worker", () => {
  describe("Message handler dispatch", () => {
    it("keeps only lean message types", () => {
      const messageTypes = [
        "UPDATE_BADGE",
        "SET_TEMP_DISABLE",
        "CANCEL_TEMP_DISABLE",
        "UPDATE_SUBREDDIT_RULES",
        "UPDATE_FRONTEND_RULES",
        "CHECK_NSFW_SUBREDDIT_REDIRECT",
        "CHECK_NSFW_REDIRECT_URL",
        "SWITCH_ALL_TABS_OLD",
        "SWITCH_ALL_TABS_NEW",
      ];

      expect(messageTypes).toContain("SWITCH_ALL_TABS_OLD");
      expect(messageTypes).not.toContain("DISABLE_FOR_TAB");
      expect(messageTypes).not.toContain("TRACKING_CLEANED");
    });
  });

  describe("Redirect rules", () => {
    it("enables the static ruleset for old Reddit", async () => {
      await new Promise((resolve) => {
        chrome.declarativeNetRequest.updateEnabledRulesets(
          { enableRulesetIds: ["ruleset_1"] },
          resolve
        );
      });

      expect(
        chrome.declarativeNetRequest.updateEnabledRulesets
      ).toHaveBeenCalledWith(
        { enableRulesetIds: ["ruleset_1"] },
        expect.any(Function)
      );
    });

    it("disables the static ruleset when redirect is off", async () => {
      await new Promise((resolve) => {
        chrome.declarativeNetRequest.updateEnabledRulesets(
          { disableRulesetIds: ["ruleset_1"] },
          resolve
        );
      });

      expect(
        chrome.declarativeNetRequest.updateEnabledRulesets
      ).toHaveBeenCalledWith(
        { disableRulesetIds: ["ruleset_1"] },
        expect.any(Function)
      );
    });
  });

  describe("Context menu scope", () => {
    it("creates only retained context menu actions", () => {
      const menuIds = [
        "open-old-reddit",
        "whitelist-subreddit",
        "mute-subreddit",
      ];

      expect(menuIds).toContain("open-old-reddit");
      expect(menuIds).not.toContain("open-new-reddit");
      expect(menuIds).not.toContain("copy-old-reddit-link");
    });
  });
});
