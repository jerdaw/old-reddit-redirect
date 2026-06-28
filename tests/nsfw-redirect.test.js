import { describe, it, expect, beforeEach, vi } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const localStore = {};
const syncStore = {};

function resetStore(store) {
  Object.keys(store).forEach((key) => {
    delete store[key];
  });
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
        keys.forEach((key) => {
          result[key] = store[key];
        });
      } else if (typeof keys === "object") {
        Object.entries(keys).forEach(([key, defaultValue]) => {
          result[key] = key in store ? store[key] : defaultValue;
        });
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
      list.forEach((key) => {
        delete store[key];
      });
      callback?.();
    }),
    clear: vi.fn((callback) => {
      resetStore(store);
      callback?.();
    }),
  };
}

globalThis.chrome = {
  runtime: {
    lastError: null,
    sendMessage: vi.fn(() => Promise.resolve({})),
  },
  storage: {
    local: createStorageArea(localStore),
    sync: createStorageArea(syncStore),
    onChanged: { addListener: vi.fn() },
  },
  tabs: {
    update: vi.fn(() => Promise.resolve()),
  },
};
window.chrome = globalThis.chrome;

const storageModule = await import("../src/core/storage.js");

function executeClassicScript(relativePath) {
  const script = fs.readFileSync(
    path.join(__dirname, "..", relativePath),
    "utf8"
  );
  new Function(script)();
}

executeClassicScript("src/core/nsfw-redirect.js");
executeClassicScript("src/content/nsfw-redirect-detector.js");

const originalPushState = window.history.pushState;
const originalReplaceState = window.history.replaceState;

function getStorage() {
  return storageModule.default;
}

function getNsfwRedirect() {
  return globalThis.NsfwRedirect || window.NsfwRedirect;
}

function getDetector() {
  return globalThis.NsfwRedirectDetector || window.NsfwRedirectDetector;
}

function reloadDetectorScript() {
  window.history.pushState = originalPushState;
  window.history.replaceState = originalReplaceState;
  delete globalThis.NsfwRedirectDetector;
  delete window.NsfwRedirectDetector;
  delete globalThis.__oreNsfwRedirectDetectorInitialized;
  delete window.__oreNsfwRedirectDetectorInitialized;
  executeClassicScript("src/content/nsfw-redirect-detector.js");
}

function flushAsyncWork() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("NSFW subreddit redirect - storage", () => {
  beforeEach(() => {
    resetStore(localStore);
    resetStore(syncStore);
  });

  it("should default nsfwRedirect.enabled to false in the schema", () => {
    expect(window.StorageSchema.DEFAULTS.nsfwRedirect).toEqual({
      enabled: false,
    });
  });

  it("should round-trip the NSFW redirect setting through storage", async () => {
    const Storage = getStorage();

    expect(await Storage.getNsfwRedirect()).toEqual({ enabled: false });

    await Storage.setNsfwRedirect({ enabled: true });

    expect(await Storage.getNsfwRedirect()).toEqual({ enabled: true });
    expect(await Storage.isNsfwRedirectEnabled()).toBe(true);
  });
});

describe("NSFW subreddit redirect - helper logic", () => {
  it("should extract subreddit names from subreddit-scoped URLs", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.extractSubredditFromUrl(
        "https://www.reddit.com/r/FireEmblem/comments/abc123/test-post/"
      )
    ).toBe("fireemblem");
  });

  it("should ignore URLs without a subreddit in the path", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.extractSubredditFromUrl(
        "https://www.reddit.com/comments/abc"
      )
    ).toBeNull();
    expect(NsfwRedirect.isEligibleSubredditUrl("https://www.reddit.com/")).toBe(
      false
    );
  });

  it("should build old Reddit URLs while preserving path, query, and hash", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.buildOldRedditUrl(
        "https://www.reddit.com/r/test/comments/abc123/post/?sort=new#thing_t1_xyz"
      )
    ).toBe(
      "https://old.reddit.com/r/test/comments/abc123/post/?sort=new#thing_t1_xyz"
    );
  });

  it("should parse subreddit about payloads", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.parseSubredditAboutPayload({ data: { over18: true } })
    ).toBe(true);
    expect(
      NsfwRedirect.parseSubredditAboutPayload({ data: { over18: false } })
    ).toBe(false);
    expect(NsfwRedirect.parseSubredditAboutPayload({ data: {} })).toBeNull();
  });

  it("should not redirect when the feature is disabled", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.shouldRedirectForNsfwSubreddit({
        redirectEnabled: true,
        tempDisableActive: false,
        tabDisabled: false,
        featureEnabled: false,
        subredditIsNsfw: true,
      })
    ).toBe(false);
  });

  it("should still redirect when the main redirect toggle is off", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.shouldRedirectForNsfwSubreddit({
        redirectEnabled: false,
        tempDisableActive: false,
        tabDisabled: false,
        featureEnabled: true,
        subredditIsNsfw: true,
      })
    ).toBe(true);
  });

  it("should not redirect while temporary disable is active", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.shouldRedirectForNsfwSubreddit({
        redirectEnabled: true,
        tempDisableActive: true,
        tabDisabled: false,
        featureEnabled: true,
        subredditIsNsfw: true,
      })
    ).toBe(false);
  });

  it("should not redirect when the tab is session-disabled", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.shouldRedirectForNsfwSubreddit({
        redirectEnabled: true,
        tempDisableActive: false,
        tabDisabled: true,
        featureEnabled: true,
        subredditIsNsfw: true,
      })
    ).toBe(false);
  });

  it("should redirect when the subreddit metadata says over18=true", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.shouldRedirectForNsfwSubreddit({
        redirectEnabled: true,
        tempDisableActive: false,
        tabDisabled: false,
        featureEnabled: true,
        subredditIsNsfw: true,
      })
    ).toBe(true);
  });

  it("should not redirect when the subreddit metadata says over18=false", () => {
    const NsfwRedirect = getNsfwRedirect();

    expect(
      NsfwRedirect.shouldRedirectForNsfwSubreddit({
        redirectEnabled: true,
        tempDisableActive: false,
        tabDisabled: false,
        featureEnabled: true,
        subredditIsNsfw: false,
      })
    ).toBe(false);
  });
});

describe("NSFW subreddit redirect - detector", () => {
  beforeEach(() => {
    reloadDetectorScript();
    chrome.runtime.sendMessage.mockClear();
  });

  it("should ignore old Reddit and non-subreddit URLs", () => {
    const Detector = getDetector();

    expect(
      Detector.shouldCheckUrl("https://old.reddit.com/r/test/comments/abc123")
    ).toBe(false);
    expect(Detector.shouldCheckUrl("https://www.reddit.com/")).toBe(false);
  });

  it("should identify subreddit-scoped Reddit URLs", () => {
    const Detector = getDetector();

    expect(
      Detector.shouldCheckUrl("https://www.reddit.com/r/test/comments/abc123")
    ).toBe(true);
  });

  it("should send a redirect check only for subreddit-scoped URLs", async () => {
    const Detector = getDetector();

    const subredditUrl =
      "https://www.reddit.com/r/test/comments/abc123?from=detector";

    expect(await Detector.requestRedirectCheck(subredditUrl)).toBe(true);
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: "CHECK_NSFW_SUBREDDIT_REDIRECT",
      url: subredditUrl,
    });

    chrome.runtime.sendMessage.mockClear();

    expect(await Detector.requestRedirectCheck("https://www.reddit.com/")).toBe(
      false
    );
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it("should suppress duplicate checks for the same normalized URL", async () => {
    const Detector = getDetector();
    const subredditUrl =
      "https://www.reddit.com/r/test/comments/abc123?from=detector";

    expect(await Detector.requestRedirectCheck(subredditUrl)).toBe(true);
    expect(await Detector.requestRedirectCheck(subredditUrl)).toBe(false);

    expect(chrome.runtime.sendMessage).toHaveBeenCalledTimes(1);
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: "CHECK_NSFW_SUBREDDIT_REDIRECT",
      url: subredditUrl,
    });
  });

  it("should ignore invalid URLs without throwing", async () => {
    const Detector = getDetector();

    expect(Detector.shouldCheckUrl("https://[not-a-host")).toBe(false);
    await expect(
      Detector.requestRedirectCheck("https://[not-a-host")
    ).resolves.toBe(false);
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it("should rerun checks for SPA navigation hooks", async () => {
    const Detector = getDetector();
    const requestRedirectCheck = vi
      .spyOn(Detector, "requestRedirectCheck")
      .mockResolvedValue(false);

    Detector.init();
    requestRedirectCheck.mockClear();

    window.history.pushState({}, "", "/r/pushstate");
    await flushAsyncWork();

    window.history.replaceState({}, "", "/r/replacestate");
    await flushAsyncWork();

    window.dispatchEvent(new PopStateEvent("popstate"));
    await flushAsyncWork();

    window.dispatchEvent(new Event("pageshow"));
    await flushAsyncWork();

    expect(requestRedirectCheck).toHaveBeenCalledTimes(4);
    requestRedirectCheck.mockRestore();
  });
});
