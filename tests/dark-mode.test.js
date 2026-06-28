import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyDarkMode, initDarkMode } from "../modules/core/dark-mode.js";

let storedPrefs;
let mediaQuery;

function setStoredPrefs(enabled) {
  storedPrefs = { darkMode: { enabled } };
}

function createChromeMock() {
  return {
    storage: {
      local: {
        get: vi.fn((defaults) =>
          Promise.resolve({
            ...defaults,
            darkMode: {
              ...defaults.darkMode,
              ...storedPrefs.darkMode,
            },
          })
        ),
      },
    },
  };
}

function setMatchMedia(matches) {
  mediaQuery = {
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn(() => mediaQuery),
  });

  return mediaQuery;
}

async function runCleanupHandlers() {
  const cleanups = window.orrCleanup || [];
  window.orrCleanup = [];
  for (const cleanup of cleanups) {
    cleanup();
  }
}

describe("Dark mode module", () => {
  beforeEach(() => {
    document.documentElement.className = "";
    document.body.className = "";
    localStorage.clear();
    setStoredPrefs("auto");
    setMatchMedia(false);
    const chromeMock = createChromeMock();
    global.chrome = chromeMock;
    window.chrome = chromeMock;
    window.orrCleanup = [];
  });

  afterEach(async () => {
    await runCleanupHandlers();
    vi.restoreAllMocks();
  });

  it("falls back to auto when the stored mode is invalid", async () => {
    setStoredPrefs("sepia");
    setMatchMedia(true);

    await applyDarkMode();

    expect(document.body.classList.contains("orr-dark-mode")).toBe(true);
    expect(localStorage.getItem("ore-theme-cache")).toBe("dark");
  });

  it("removes dark mode classes for light mode", async () => {
    setStoredPrefs("light");
    document.documentElement.classList.add("orr-dark-mode");
    document.body.classList.add("orr-dark-mode");

    await applyDarkMode();

    expect(document.documentElement.classList.contains("orr-dark-mode")).toBe(
      false
    );
    expect(document.body.classList.contains("orr-dark-mode")).toBe(false);
    expect(localStorage.getItem("ore-theme-cache")).toBe("light");
  });

  it("adds the body dark mode class for dark mode", async () => {
    setStoredPrefs("dark");
    setMatchMedia(false);

    await applyDarkMode();

    expect(document.body.classList.contains("orr-dark-mode")).toBe(true);
    expect(localStorage.getItem("ore-theme-cache")).toBe("dark");
  });

  it("follows matchMedia when auto mode is selected", async () => {
    setStoredPrefs("auto");
    setMatchMedia(false);

    await applyDarkMode();

    expect(document.body.classList.contains("orr-dark-mode")).toBe(false);
    expect(localStorage.getItem("ore-theme-cache")).toBe("light");

    setMatchMedia(true);
    await applyDarkMode();

    expect(document.body.classList.contains("orr-dark-mode")).toBe(true);
    expect(localStorage.getItem("ore-theme-cache")).toBe("dark");
  });

  it("reapplies auto mode when the color scheme listener fires", async () => {
    setStoredPrefs("auto");
    setMatchMedia(false);

    await initDarkMode();

    expect(mediaQuery.addEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function)
    );
    expect(document.body.classList.contains("orr-dark-mode")).toBe(false);

    mediaQuery.matches = true;
    const changeHandler = mediaQuery.addEventListener.mock.calls[0][1];
    await changeHandler();

    expect(document.body.classList.contains("orr-dark-mode")).toBe(true);
  });

  it("removes the color scheme listener during cleanup", async () => {
    await initDarkMode();

    const changeHandler = mediaQuery.addEventListener.mock.calls[0][1];
    await runCleanupHandlers();

    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith(
      "change",
      changeHandler
    );
  });
});
