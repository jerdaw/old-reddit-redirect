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

const ALLOWLISTED_PREFIXES = [
  "/media",
  "/mod",
  "/poll",
  "/settings",
  "/topics",
  "/vault",
  "/avatar",
  "/talk",
  "/coins",
  "/premium",
  "/predictions",
  "/rpan",
];

function createEvent() {
  return { addListener: vi.fn() };
}

function createChromeMock(tabs) {
  let messageListener = null;

  const chrome = {
    declarativeNetRequest: {
      updateEnabledRulesets: vi.fn((_opts, callback) => callback?.()),
      getDynamicRules: vi.fn((callback) => callback([])),
      updateDynamicRules: vi.fn((_opts, callback) => callback?.()),
    },
    action: {
      setBadgeBackgroundColor: vi.fn((_opts, callback) => callback?.()),
      setBadgeText: vi.fn((_opts, callback) => callback?.()),
      setTitle: vi.fn((_opts, callback) => callback?.()),
    },
    tabs: {
      query: vi.fn(() => Promise.resolve(tabs)),
      create: vi.fn((_opts, callback) => callback?.()),
      update: vi.fn(() => Promise.resolve()),
      sendMessage: vi.fn((_id, _message, callback) => callback?.()),
    },
    runtime: {
      lastError: null,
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
      onChanged: createEvent(),
      local: {
        get: vi.fn((_keys, callback) => callback?.({})),
        set: vi.fn((_values, callback) => callback?.()),
        clear: vi.fn((callback) => callback?.()),
      },
      sync: {
        clear: vi.fn((callback) => callback?.()),
      },
    },
    commands: { onCommand: createEvent() },
    contextMenus: {
      removeAll: vi.fn((callback) => callback?.()),
      create: vi.fn((_opts, callback) => callback?.()),
      onClicked: createEvent(),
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
    getMessageListener: () => messageListener,
  };
}

function loadBackground(tabs) {
  const { chrome, getMessageListener } = createChromeMock(tabs);
  globalThis.chrome = chrome;
  globalThis.Logger = {
    error: vi.fn(),
    handleChromeError: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  };
  globalThis.Storage = {
    addMutedSubreddit: vi.fn(),
    get: vi.fn(),
    getEnabled: vi.fn(),
    getStats: vi.fn(),
    getSubredditOverrides: vi.fn(),
    getTemporaryDisable: vi.fn(),
    incrementRedirectCount: vi.fn(),
    initialize: vi.fn(),
    isNsfwRedirectEnabled: vi.fn(),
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
    sendMessage(message) {
      return new Promise((resolve) => {
        const keepAlive = getMessageListener()(message, {}, resolve);
        expect(keepAlive).toBe(true);
      });
    },
  };
}

describe("Switch all tabs runtime handling", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("switches supported Reddit tabs to old Reddit through the background message handler", async () => {
    const { chrome, sendMessage } = loadBackground([
      { id: 1, url: "https://www.reddit.com/r/javascript" },
      { id: 2, url: "https://reddit.com/r/programming" },
      { id: 3, url: "https://new.reddit.com/gallery/abc123" },
      {
        id: 4,
        url: "https://np.reddit.com/r/news/comments/abc?sort=new#thing",
      },
      { id: 5, url: "https://www.reddit.com/settings" },
      { id: 6, url: "not a url" },
    ]);

    await expect(sendMessage({ type: "SWITCH_ALL_TABS_OLD" })).resolves.toEqual(
      { count: 4 }
    );

    expect(chrome.tabs.query).toHaveBeenCalledWith({
      url: [
        "*://www.reddit.com/*",
        "*://reddit.com/*",
        "*://new.reddit.com/*",
        "*://np.reddit.com/*",
      ],
    });
    expect(chrome.tabs.update).toHaveBeenNthCalledWith(1, 1, {
      url: "https://old.reddit.com/r/javascript",
    });
    expect(chrome.tabs.update).toHaveBeenNthCalledWith(2, 2, {
      url: "https://old.reddit.com/r/programming",
    });
    expect(chrome.tabs.update).toHaveBeenNthCalledWith(3, 3, {
      url: "https://old.reddit.com/comments/abc123",
    });
    expect(chrome.tabs.update).toHaveBeenNthCalledWith(4, 4, {
      url: "https://old.reddit.com/r/news/comments/abc?sort=new#thing",
    });
  });

  it.each(ALLOWLISTED_PREFIXES)(
    "skips allowlisted %s paths when switching to old Reddit",
    async (prefix) => {
      const { chrome, sendMessage } = loadBackground([
        { id: 1, url: `https://www.reddit.com${prefix}/example` },
      ]);

      await expect(
        sendMessage({ type: "SWITCH_ALL_TABS_OLD" })
      ).resolves.toEqual({ count: 0 });
      expect(chrome.tabs.update).not.toHaveBeenCalled();
    }
  );

  it("does not skip subreddit paths that merely contain allowlisted words", async () => {
    const { chrome, sendMessage } = loadBackground([
      { id: 1, url: "https://www.reddit.com/r/settings" },
    ]);

    await expect(sendMessage({ type: "SWITCH_ALL_TABS_OLD" })).resolves.toEqual(
      { count: 1 }
    );
    expect(chrome.tabs.update).toHaveBeenCalledWith(1, {
      url: "https://old.reddit.com/r/settings",
    });
  });

  it("switches old Reddit tabs to new Reddit through the background message handler", async () => {
    const { chrome, sendMessage } = loadBackground([
      { id: 1, url: "https://old.reddit.com/r/javascript" },
      {
        id: 2,
        url: "https://old.reddit.com/r/test/comments/abc123?sort=new#thing",
      },
      { id: 3, url: "not a url" },
    ]);

    await expect(sendMessage({ type: "SWITCH_ALL_TABS_NEW" })).resolves.toEqual(
      { count: 2 }
    );

    expect(chrome.tabs.query).toHaveBeenCalledWith({
      url: ["*://old.reddit.com/*"],
    });
    expect(chrome.tabs.update).toHaveBeenNthCalledWith(1, 1, {
      url: "https://www.reddit.com/r/javascript",
    });
    expect(chrome.tabs.update).toHaveBeenNthCalledWith(2, 2, {
      url: "https://www.reddit.com/r/test/comments/abc123?sort=new#thing",
    });
  });

  it("returns an error for unknown message types without throwing", async () => {
    const { chrome, sendMessage } = loadBackground([]);

    await expect(sendMessage({ type: "UNKNOWN" })).resolves.toEqual({
      error: "Unknown message type",
    });
    expect(chrome.tabs.update).not.toHaveBeenCalled();
  });
});
