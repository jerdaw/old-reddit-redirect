import { beforeEach, describe, expect, it, vi } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backgroundScript = fs.readFileSync(
  path.join(__dirname, "..", "src/core/background.js"),
  "utf8"
);

function createEvent() {
  return { addListener: vi.fn() };
}

function createChromeMock({ dynamicRules = [], tabs = [] } = {}) {
  let messageListener = null;
  let contextMenuClickListener = null;

  const chrome = {
    declarativeNetRequest: {
      updateEnabledRulesets: vi.fn((_opts, callback) => callback?.()),
      getEnabledRulesets: vi.fn((callback) => callback(["ruleset_1"])),
      getDynamicRules: vi.fn((callback) => callback(dynamicRules)),
      updateDynamicRules: vi.fn((_opts, callback) => callback?.()),
    },
    action: {
      setBadgeBackgroundColor: vi.fn((_opts, callback) => callback?.()),
      setBadgeText: vi.fn((_opts, callback) => callback?.()),
      setTitle: vi.fn((_opts, callback) => callback?.()),
    },
    tabs: {
      query: vi.fn((_query, callback) => {
        callback?.(tabs);
        return Promise.resolve(tabs);
      }),
      create: vi.fn((_opts, callback) => callback?.()),
      update: vi.fn(() => Promise.resolve()),
      sendMessage: vi.fn((_id, _message, callback) => callback?.()),
    },
    runtime: {
      lastError: null,
      sendMessage: vi.fn(() => Promise.resolve()),
      getManifest: vi.fn(() => ({ version: "19.1.0" })),
      onInstalled: createEvent(),
      onStartup: createEvent(),
      onMessage: {
        addListener: vi.fn((listener) => {
          messageListener = listener;
        }),
      },
    },
    storage: {
      local: {
        get: vi.fn((_keys, callback) => callback?.({})),
        set: vi.fn((_values, callback) => callback?.()),
        clear: vi.fn((callback) => callback?.()),
      },
      sync: {
        clear: vi.fn((callback) => callback?.()),
      },
      onChanged: createEvent(),
    },
    commands: { onCommand: createEvent() },
    contextMenus: {
      removeAll: vi.fn((callback) => callback?.()),
      create: vi.fn((_opts, callback) => callback?.()),
      onClicked: {
        addListener: vi.fn((listener) => {
          contextMenuClickListener = listener;
        }),
      },
    },
    alarms: {
      create: vi.fn(),
      clear: vi.fn((_name, callback) => callback?.()),
      onAlarm: createEvent(),
    },
    webNavigation: { onCompleted: createEvent() },
    permissions: {
      onAdded: createEvent(),
      onRemoved: createEvent(),
    },
  };

  return {
    chrome,
    getContextMenuClickListener: () => contextMenuClickListener,
    getMessageListener: () => messageListener,
  };
}

function loadBackground({
  dynamicRules = [],
  enabled = true,
  subredditOverrides = { whitelist: [], mutedSubreddits: [] },
  tabs = [],
} = {}) {
  const { chrome, getContextMenuClickListener, getMessageListener } =
    createChromeMock({ dynamicRules, tabs });
  globalThis.chrome = chrome;
  globalThis.Logger = {
    error: vi.fn(),
    handleChromeError: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  };
  globalThis.RedditPermissions = {
    hasRequiredAccess: vi.fn(async () => true),
  };
  globalThis.Storage = {
    addMutedSubreddit: vi.fn(),
    get: vi.fn(),
    getEnabled: vi.fn(async () => enabled),
    getStats: vi.fn(async () => ({ todayRedirects: 0 })),
    getSubredditOverrides: vi.fn(async () => subredditOverrides),
    getTemporaryDisable: vi.fn(async () => ({ active: false })),
    incrementRedirectCount: vi.fn(),
    initialize: vi.fn(),
    isNsfwRedirectEnabled: vi.fn(async () => false),
    migrateFromLegacy: vi.fn(),
    setEnabled: vi.fn(),
    setSubredditOverrides: vi.fn(),
    setTemporaryDisable: vi.fn(),
  };
  globalThis.NsfwRedirect = {
    buildOldRedditUrl: vi.fn(),
    buildSubredditAboutUrl: vi.fn(),
    extractSubredditFromUrl: vi.fn(),
    isEligibleSubredditUrl: vi.fn(),
    normalizeSubredditName: vi.fn(),
    parseSubredditAboutPayload: vi.fn(),
    shouldRedirectForNsfwSubreddit: vi.fn(),
  };

  new Function(backgroundScript)();

  return {
    chrome,
    clickContextMenu(info) {
      const listener = getContextMenuClickListener();
      expect(listener).toEqual(expect.any(Function));
      return listener(info);
    },
    getContextMenuClickListener,
    sendMessage(message) {
      return new Promise((resolve) => {
        const listener = getMessageListener();
        expect(listener).toEqual(expect.any(Function));
        const keepAlive = listener(message, {}, resolve);
        expect(keepAlive).toBe(true);
      });
    },
    Storage: globalThis.Storage,
  };
}

describe("Background service worker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Dynamic subreddit rules", () => {
    it("removes existing generated rules before adding whitelist rules", async () => {
      const { chrome, sendMessage, Storage } = loadBackground({
        dynamicRules: [{ id: 1000 }, { id: 999 }, { id: 1004 }],
        subredditOverrides: {
          whitelist: ["programming", "c++"],
          mutedSubreddits: [],
        },
      });

      await expect(
        sendMessage({ type: "UPDATE_SUBREDDIT_RULES" })
      ).resolves.toEqual({ success: true });

      expect(Storage.getSubredditOverrides).toHaveBeenCalledTimes(1);
      expect(
        chrome.declarativeNetRequest.updateDynamicRules
      ).toHaveBeenNthCalledWith(
        1,
        { removeRuleIds: [1000, 1004] },
        expect.any(Function)
      );

      const addRules =
        chrome.declarativeNetRequest.updateDynamicRules.mock.calls[1][0]
          .addRules;
      expect(addRules).toHaveLength(2);
      expect(addRules[0]).toMatchObject({
        id: 1000,
        priority: 2,
        action: { type: "allow" },
        condition: {
          regexFilter: "^https?://(?:www\\.)?reddit\\.com/r/programming(?:/|$)",
          resourceTypes: ["main_frame"],
        },
      });
      expect(addRules[1].condition.regexFilter).toBe(
        "^https?://(?:www\\.)?reddit\\.com/r/c\\+\\+(?:/|$)"
      );
      expect(
        chrome.declarativeNetRequest.updateEnabledRulesets
      ).toHaveBeenCalledWith(
        { enableRulesetIds: ["ruleset_1"] },
        expect.any(Function)
      );
    });

    it("removes generated rules and adds none for an empty whitelist", async () => {
      const { chrome, sendMessage } = loadBackground({
        dynamicRules: [{ id: 1000 }, { id: 1001 }, { id: 998 }],
        subredditOverrides: { whitelist: [], mutedSubreddits: [] },
      });

      await expect(
        sendMessage({ type: "UPDATE_SUBREDDIT_RULES" })
      ).resolves.toEqual({ success: true });

      expect(
        chrome.declarativeNetRequest.updateDynamicRules
      ).toHaveBeenCalledTimes(1);
      expect(
        chrome.declarativeNetRequest.updateDynamicRules
      ).toHaveBeenCalledWith(
        { removeRuleIds: [1000, 1001] },
        expect.any(Function)
      );
    });

    it("adds whitelist rules without a remove call when no generated rules exist", async () => {
      const { chrome, sendMessage } = loadBackground({
        dynamicRules: [{ id: 20 }],
        subredditOverrides: {
          whitelist: ["javascript"],
          mutedSubreddits: [],
        },
      });

      await expect(
        sendMessage({ type: "UPDATE_SUBREDDIT_RULES" })
      ).resolves.toEqual({ success: true });

      expect(
        chrome.declarativeNetRequest.updateDynamicRules
      ).toHaveBeenCalledTimes(1);
      expect(
        chrome.declarativeNetRequest.updateDynamicRules
      ).toHaveBeenCalledWith(
        {
          addRules: [
            {
              id: 1000,
              priority: 2,
              action: { type: "allow" },
              condition: {
                regexFilter:
                  "^https?://(?:www\\.)?reddit\\.com/r/javascript(?:/|$)",
                resourceTypes: ["main_frame"],
              },
            },
          ],
        },
        expect.any(Function)
      );
    });
  });

  describe("Context menu actions", () => {
    it("opens Reddit links on old Reddit", async () => {
      const { chrome, clickContextMenu } = loadBackground();

      await clickContextMenu({
        menuItemId: "open-old-reddit",
        linkUrl:
          "https://www.reddit.com/r/javascript/comments/abc123/post/?sort=new#thing",
      });

      expect(chrome.tabs.create).toHaveBeenCalledWith(
        {
          url: "https://old.reddit.com/r/javascript/comments/abc123/post/?sort=new#thing",
        },
        expect.any(Function)
      );
    });

    it("stores normalized subreddit exceptions and refreshes dynamic rules", async () => {
      const subredditOverrides = { whitelist: [], mutedSubreddits: [] };
      const { chrome, clickContextMenu, Storage } = loadBackground({
        subredditOverrides,
      });

      await clickContextMenu({
        menuItemId: "whitelist-subreddit",
        linkUrl: "https://www.reddit.com/r/JavaScript/comments/abc123/post/",
      });

      expect(Storage.setSubredditOverrides).toHaveBeenCalledWith({
        whitelist: ["javascript"],
        mutedSubreddits: [],
      });
      expect(
        chrome.declarativeNetRequest.updateDynamicRules
      ).toHaveBeenCalledWith(
        {
          addRules: [
            {
              id: 1000,
              priority: 2,
              action: { type: "allow" },
              condition: {
                regexFilter:
                  "^https?://(?:www\\.)?reddit\\.com/r/javascript(?:/|$)",
                resourceTypes: ["main_frame"],
              },
            },
          ],
        },
        expect.any(Function)
      );
    });

    it("mutes linked subreddits and refreshes old Reddit tabs", async () => {
      const { chrome, clickContextMenu, Storage } = loadBackground({
        tabs: [{ id: 10 }, { id: 11 }],
      });

      await clickContextMenu({
        menuItemId: "mute-subreddit",
        linkUrl: "https://www.reddit.com/r/Technology/comments/abc123/post/",
      });

      expect(Storage.addMutedSubreddit).toHaveBeenCalledWith("technology");
      expect(chrome.tabs.query).toHaveBeenCalledWith(
        { url: "*://old.reddit.com/*" },
        expect.any(Function)
      );
      expect(chrome.tabs.sendMessage).toHaveBeenNthCalledWith(
        1,
        10,
        { type: "REFRESH_SUBREDDIT_MUTING" },
        expect.any(Function)
      );
      expect(chrome.tabs.sendMessage).toHaveBeenNthCalledWith(
        2,
        11,
        { type: "REFRESH_SUBREDDIT_MUTING" },
        expect.any(Function)
      );
    });

    it("ignores invalid context menu link URLs", async () => {
      const { chrome, clickContextMenu, Storage } = loadBackground();

      await clickContextMenu({
        menuItemId: "open-old-reddit",
        linkUrl: "not a url",
      });

      expect(chrome.tabs.create).not.toHaveBeenCalled();
      expect(Storage.setSubredditOverrides).not.toHaveBeenCalled();
      expect(Storage.addMutedSubreddit).not.toHaveBeenCalled();
    });
  });

  describe("Message handler dispatch", () => {
    it("returns an error for unknown message types without throwing", async () => {
      const { chrome, sendMessage } = loadBackground();

      await expect(sendMessage({ type: "UNKNOWN" })).resolves.toEqual({
        error: "Unknown message type",
      });
      expect(
        chrome.declarativeNetRequest.updateDynamicRules
      ).not.toHaveBeenCalled();
    });
  });
});
