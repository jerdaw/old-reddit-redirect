import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const popupHtml = fs.readFileSync(
  path.join(__dirname, "..", "src/pages/popup/popup.html"),
  "utf8"
);
const popupScript = fs.readFileSync(
  path.join(__dirname, "..", "src/pages/popup/popup.js"),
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

async function loadPopup({
  darkMode = "auto",
  enabled = true,
  hasRequiredAccess = true,
  nsfwRedirectEnabled = false,
  temporaryDisable = {
    active: false,
    duration: 30 * 60 * 1000,
    expiresAt: null,
  },
} = {}) {
  document.body.innerHTML = extractBody(popupHtml);
  Object.defineProperty(document, "readyState", {
    configurable: true,
    value: "complete",
  });

  const storage = {
    getDarkMode: vi.fn(() => Promise.resolve({ enabled: darkMode })),
    getEnabled: vi.fn(() => Promise.resolve(enabled)),
    getNsfwRedirect: vi.fn(() =>
      Promise.resolve({ enabled: nsfwRedirectEnabled })
    ),
    getStats: vi.fn(() =>
      Promise.resolve({ todayRedirects: 5, totalRedirects: 42 })
    ),
    getTemporaryDisable: vi.fn(() => Promise.resolve(temporaryDisable)),
    setDarkMode: vi.fn(() => Promise.resolve()),
    setEnabled: vi.fn(() => Promise.resolve()),
    setNsfwRedirect: vi.fn(() => Promise.resolve()),
  };
  const redditPermissions = {
    hasRequiredAccess: vi.fn(() => Promise.resolve(hasRequiredAccess)),
    requestRequiredAccess: vi.fn(() => Promise.resolve(true)),
  };
  const chromeMock = {
    runtime: {
      lastError: null,
      openOptionsPage: vi.fn(),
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

  new Function(popupScript)();
  await flushAsyncWork();

  return { chrome: chromeMock, redditPermissions, storage };
}

describe("popup interactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("stores redirect toggle changes and refreshes rules and badge state", async () => {
    const { chrome, storage } = await loadPopup({ enabled: true });
    const toggle = document.getElementById("main-toggle");

    toggle.checked = false;
    change(toggle);
    await flushAsyncWork();

    expect(storage.setEnabled).toHaveBeenCalledWith(false);
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: "UPDATE_FRONTEND_RULES",
    });
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: "UPDATE_BADGE",
    });
  });

  it.each([
    ["0", 60 * 1000],
    ["2000", 24 * 60 * 60 * 1000],
  ])(
    "clamps pause minutes value %s before sending milliseconds",
    async (input, expectedDuration) => {
      const { chrome } = await loadPopup();
      const pauseMinutes = document.getElementById("pause-minutes");

      pauseMinutes.value = input;
      click(document.getElementById("pause-redirect"));
      await flushAsyncWork();

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: "SET_TEMP_DISABLE",
        duration: expectedDuration,
      });
    }
  );

  it("cycles dark mode through auto, light, dark, and back to auto", async () => {
    const { chrome, storage } = await loadPopup({ darkMode: "auto" });
    const darkModeToggle = document.getElementById("dark-mode-toggle");

    click(darkModeToggle);
    await flushAsyncWork();
    click(darkModeToggle);
    await flushAsyncWork();
    click(darkModeToggle);
    await flushAsyncWork();

    expect(storage.setDarkMode).toHaveBeenNthCalledWith(1, {
      enabled: "light",
    });
    expect(storage.setDarkMode).toHaveBeenNthCalledWith(2, {
      enabled: "dark",
    });
    expect(storage.setDarkMode).toHaveBeenNthCalledWith(3, {
      enabled: "auto",
    });
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(
      99,
      { type: "REFRESH_DARK_MODE" },
      expect.any(Function)
    );
  });

  it("sends tab switching messages", async () => {
    const { chrome } = await loadPopup();

    click(document.getElementById("switch-all-old"));
    click(document.getElementById("switch-all-new"));
    await flushAsyncWork();

    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: "SWITCH_ALL_TABS_OLD",
    });
    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: "SWITCH_ALL_TABS_NEW",
    });
  });

  it("requests Reddit access from the supported permission helper", async () => {
    const { redditPermissions } = await loadPopup({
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
