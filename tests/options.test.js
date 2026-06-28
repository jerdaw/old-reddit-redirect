import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const optionsHtml = fs.readFileSync(
  path.join(__dirname, "..", "src/pages/options/options.html"),
  "utf8"
);
const optionsScript = fs.readFileSync(
  path.join(__dirname, "..", "src/pages/options/options.js"),
  "utf8"
);

function extractBody(html) {
  return html.match(/<body[^>]*>([\s\S]*)<\/body>/i)[1];
}

function flushAsyncWork() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function click(element) {
  element.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

function change(element) {
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

async function loadOptions({
  contentFiltering = { mutedKeywords: [], caseSensitive: false },
  darkMode = { enabled: "auto" },
  enabled = true,
  hasRequiredAccess = true,
  nagBlocking = { enabled: true },
  nsfwControls = {
    enabled: false,
    visibility: "show",
    allowedSubreddits: [],
  },
  nsfwRedirect = { enabled: false },
  stats = { todayRedirects: 3, totalRedirects: 12 },
  subredditOverrides = { whitelist: [], mutedSubreddits: [] },
} = {}) {
  document.body.innerHTML = extractBody(optionsHtml);
  Object.defineProperty(document, "readyState", {
    configurable: true,
    value: "complete",
  });

  const storage = {
    clearStats: vi.fn(() => Promise.resolve()),
    getContentFiltering: vi.fn(() => Promise.resolve(contentFiltering)),
    getDarkMode: vi.fn(() => Promise.resolve(darkMode)),
    getEnabled: vi.fn(() => Promise.resolve(enabled)),
    getNagBlocking: vi.fn(() => Promise.resolve(nagBlocking)),
    getNsfwControls: vi.fn(() => Promise.resolve(nsfwControls)),
    getNsfwRedirect: vi.fn(() => Promise.resolve(nsfwRedirect)),
    getStats: vi.fn(() => Promise.resolve(stats)),
    getSubredditOverrides: vi.fn(() => Promise.resolve(subredditOverrides)),
    setContentFiltering: vi.fn(() => Promise.resolve()),
    setDarkMode: vi.fn(() => Promise.resolve()),
    setEnabled: vi.fn(() => Promise.resolve()),
    setNagBlocking: vi.fn(() => Promise.resolve()),
    setNsfwControls: vi.fn(() => Promise.resolve()),
    setNsfwRedirect: vi.fn(() => Promise.resolve()),
    setSubredditOverrides: vi.fn(() => Promise.resolve()),
  };
  const redditPermissions = {
    hasRequiredAccess: vi.fn(() => Promise.resolve(hasRequiredAccess)),
    requestRequiredAccess: vi.fn(() => Promise.resolve(true)),
  };
  const chromeMock = {
    runtime: {
      lastError: null,
      sendMessage: vi.fn(() => Promise.resolve({})),
    },
    tabs: {
      query: vi.fn((_query, callback) => callback([{ id: 99 }])),
      sendMessage: vi.fn((_tabId, _message, callback) => callback?.()),
    },
  };

  window.Storage = storage;
  window.RedditPermissions = redditPermissions;
  globalThis.chrome = chromeMock;
  window.chrome = chromeMock;

  new Function(optionsScript)();
  await flushAsyncWork();

  return { chrome: chromeMock, redditPermissions, storage };
}

describe("options interactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.useRealTimers();
  });

  it("normalizes subreddit exceptions and refreshes dynamic rules", async () => {
    const { chrome, storage } = await loadOptions();

    document.getElementById("whitelist-input").value = "/r/AskReddit";
    click(document.getElementById("add-whitelist"));
    await flushAsyncWork();

    expect(storage.setSubredditOverrides).toHaveBeenCalledWith({
      whitelist: ["askreddit"],
      mutedSubreddits: [],
    });
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: "UPDATE_SUBREDDIT_RULES",
    });
  });

  it("normalizes muted subreddits before saving", async () => {
    const { chrome, storage } = await loadOptions();

    document.getElementById("muted-subreddit-input").value = "r/Pics";
    click(document.getElementById("add-muted-subreddit"));
    await flushAsyncWork();

    expect(storage.setSubredditOverrides).toHaveBeenCalledWith({
      whitelist: [],
      mutedSubreddits: ["pics"],
    });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(
      99,
      { type: "REFRESH_SUBREDDIT_MUTING" },
      expect.any(Function)
    );
  });

  it("persists muted keywords and case-sensitive matching", async () => {
    const { chrome, storage } = await loadOptions();

    document.getElementById("keyword-input").value = "Spoiler";
    click(document.getElementById("add-keyword"));
    await flushAsyncWork();

    expect(storage.setContentFiltering).toHaveBeenCalledWith({
      mutedKeywords: ["Spoiler"],
      caseSensitive: false,
    });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(
      99,
      { type: "REFRESH_CONTENT_FILTERING" },
      expect.any(Function)
    );

    document.getElementById("case-sensitive").checked = true;
    change(document.getElementById("case-sensitive"));
    await flushAsyncWork();

    expect(storage.setContentFiltering).toHaveBeenLastCalledWith({
      mutedKeywords: ["Spoiler"],
      caseSensitive: true,
    });
    expect(chrome.tabs.sendMessage).toHaveBeenLastCalledWith(
      99,
      { type: "REFRESH_CONTENT_FILTERING" },
      expect.any(Function)
    );
  });

  it("removing rendered pills updates storage", async () => {
    const { chrome, storage } = await loadOptions({
      contentFiltering: {
        mutedKeywords: ["spoiler"],
        caseSensitive: false,
      },
      subredditOverrides: {
        whitelist: ["programming"],
        mutedSubreddits: ["pics"],
      },
    });

    click(document.querySelector("#whitelist .remove-pill"));
    await flushAsyncWork();
    expect(storage.setSubredditOverrides).toHaveBeenCalledWith({
      whitelist: [],
      mutedSubreddits: ["pics"],
    });
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: "UPDATE_SUBREDDIT_RULES",
    });

    click(document.querySelector("#keyword-list .remove-pill"));
    await flushAsyncWork();
    expect(storage.setContentFiltering).toHaveBeenCalledWith({
      mutedKeywords: [],
      caseSensitive: false,
    });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(
      99,
      { type: "REFRESH_CONTENT_FILTERING" },
      expect.any(Function)
    );
  });

  it("persists retained nag blocking and NSFW controls settings", async () => {
    const { chrome, storage } = await loadOptions({
      nsfwControls: {
        enabled: false,
        visibility: "show",
        allowedSubreddits: [],
      },
    });

    document.getElementById("nag-blocking-enabled").checked = false;
    change(document.getElementById("nag-blocking-enabled"));
    await flushAsyncWork();
    expect(storage.setNagBlocking).toHaveBeenCalledWith({ enabled: false });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(
      99,
      { type: "REFRESH_NAG_BLOCKING" },
      expect.any(Function)
    );

    document.getElementById("nsfw-controls-enabled").checked = true;
    change(document.getElementById("nsfw-controls-enabled"));
    await flushAsyncWork();
    expect(storage.setNsfwControls).toHaveBeenCalledWith({
      enabled: true,
      visibility: "show",
      allowedSubreddits: [],
    });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(
      99,
      { type: "REFRESH_NSFW_CONTROLS" },
      expect.any(Function)
    );

    document.getElementById("nsfw-visibility").value = "blur";
    change(document.getElementById("nsfw-visibility"));
    await flushAsyncWork();
    expect(storage.setNsfwControls).toHaveBeenLastCalledWith({
      enabled: false,
      visibility: "blur",
      allowedSubreddits: [],
    });
    expect(chrome.tabs.sendMessage).toHaveBeenLastCalledWith(
      99,
      { type: "REFRESH_NSFW_CONTROLS" },
      expect.any(Function)
    );
  });

  it("requests Reddit access from the supported permission helper", async () => {
    const { redditPermissions } = await loadOptions({
      hasRequiredAccess: false,
    });

    expect(document.getElementById("reddit-permission-notice").hidden).toBe(
      false
    );

    click(document.getElementById("request-reddit-permission"));
    await flushAsyncWork();

    expect(redditPermissions.requestRequiredAccess).toHaveBeenCalled();
    expect(redditPermissions.hasRequiredAccess).toHaveBeenCalled();
  });
});
