import { describe, it, expect, beforeEach, vi } from "vitest";
import fs from "fs";
import path from "path";
import eslintConfig from "../eslint.config.js";

function readRepoFile(relativePath) {
  return fs.readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

function flushAsyncWork() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("Retained content module infrastructure", () => {
  describe("Repository hygiene", () => {
    it("does not keep stale constants files for removed feature families", () => {
      const staleFiles = [
        "src/core/constants.js",
        "modules/shared/constants.js",
      ];

      for (const relativePath of staleFiles) {
        expect(fs.existsSync(path.resolve(process.cwd(), relativePath))).toBe(
          false
        );
      }

      const eslintFiles = eslintConfig.flatMap((entry) => entry.files || []);
      expect(eslintFiles).not.toContain("src/core/constants.js");
    });
  });

  describe("Page Detection", () => {
    it("should detect comments pages", async () => {
      const { isCommentsPage } =
        await import("../modules/shared/page-detection.js");

      // Mock window.location
      const originalLocation = window.location;
      delete window.location;
      window.location = {
        pathname: "/r/technology/comments/abc123/test_post",
      };

      expect(isCommentsPage()).toBe(true);

      window.location = originalLocation;
    });

    it("should detect subreddit pages", async () => {
      const { isSubredditPage } =
        await import("../modules/shared/page-detection.js");

      const originalLocation = window.location;
      delete window.location;
      window.location = { pathname: "/r/technology" };

      expect(isSubredditPage()).toBe(true);

      window.location = originalLocation;
    });

    it("should detect front page", async () => {
      const { isFrontPage } =
        await import("../modules/shared/page-detection.js");

      const originalLocation = window.location;
      delete window.location;
      window.location = { pathname: "/" };

      expect(isFrontPage()).toBe(true);

      window.location = originalLocation;
    });

    it("should extract subreddit name", async () => {
      const { getCurrentSubreddit } =
        await import("../modules/shared/page-detection.js");

      const originalLocation = window.location;
      delete window.location;
      window.location = { pathname: "/r/technology/hot" };

      expect(getCurrentSubreddit()).toBe("technology");

      window.location = originalLocation;
    });

    it("should extract post ID from comments page", async () => {
      const { getCurrentPostId } =
        await import("../modules/shared/page-detection.js");

      const originalLocation = window.location;
      delete window.location;
      window.location = {
        pathname: "/r/technology/comments/abc123/test_post",
      };

      expect(getCurrentPostId()).toBe("abc123");

      window.location = originalLocation;
    });
  });

  describe("DOM Helpers", () => {
    beforeEach(() => {
      document.body.innerHTML = "";
    });

    it("should query single element", async () => {
      const { $ } = await import("../modules/shared/dom-helpers.js");

      document.body.innerHTML = '<div class="test">Hello</div>';
      const el = $(".test");

      expect(el).toBeTruthy();
      expect(el.textContent).toBe("Hello");
    });

    it("should query all matching elements", async () => {
      const { $$ } = await import("../modules/shared/dom-helpers.js");

      document.body.innerHTML = `
        <div class="item">1</div>
        <div class="item">2</div>
        <div class="item">3</div>
      `;

      const items = $$(".item");
      expect(items).toHaveLength(3);
      expect(items[0].textContent).toBe("1");
    });

    it("should create element with attributes", async () => {
      const { createElement } =
        await import("../modules/shared/dom-helpers.js");

      const el = createElement(
        "button",
        {
          className: "test-btn",
          id: "test",
          "data-value": "123",
        },
        "Click me"
      );

      expect(el.tagName).toBe("BUTTON");
      expect(el.className).toBe("test-btn");
      expect(el.id).toBe("test");
      expect(el.getAttribute("data-value")).toBe("123");
      expect(el.textContent).toBe("Click me");
    });

    it("should add/remove CSS classes", async () => {
      const { addClass, removeClass, toggleClass } =
        await import("../modules/shared/dom-helpers.js");

      const el = document.createElement("div");

      addClass(el, "active");
      expect(el.classList.contains("active")).toBe(true);

      removeClass(el, "active");
      expect(el.classList.contains("active")).toBe(false);

      toggleClass(el, "visible");
      expect(el.classList.contains("visible")).toBe(true);

      toggleClass(el, "visible");
      expect(el.classList.contains("visible")).toBe(false);
    });

    it("should debounce function calls", async () => {
      const { debounce } = await import("../modules/shared/dom-helpers.js");

      let count = 0;
      const increment = debounce(() => count++, 100);

      increment();
      increment();
      increment();

      expect(count).toBe(0); // Not called yet

      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(count).toBe(1); // Called once after debounce
    });

    it("should throttle function calls", async () => {
      const { throttle } = await import("../modules/shared/dom-helpers.js");

      let count = 0;
      const increment = throttle(() => count++, 100);

      increment();
      increment();
      increment();

      expect(count).toBe(1); // Called immediately

      await new Promise((resolve) => setTimeout(resolve, 150));
      increment();
      expect(count).toBe(2); // Called again after throttle period
    });
  });

  describe("Storage Helpers", () => {
    beforeEach(() => {
      global.chrome = {
        storage: {
          local: {
            get: vi.fn((defaults) => Promise.resolve(defaults)),
            set: vi.fn(() => Promise.resolve()),
            remove: vi.fn(() => Promise.resolve()),
            clear: vi.fn(() => Promise.resolve()),
          },
          onChanged: {
            addListener: vi.fn(),
            removeListener: vi.fn(),
          },
        },
      };
    });

    it("should get storage with defaults", async () => {
      const { getStorage } =
        await import("../modules/shared/storage-helpers.js");

      global.chrome.storage.local.get.mockResolvedValue({
        enabled: true,
        count: 42,
      });

      const result = await getStorage({ enabled: false, count: 0 });
      expect(result.enabled).toBe(true);
      expect(result.count).toBe(42);
    });

    it("should set storage values", async () => {
      const { setStorage } =
        await import("../modules/shared/storage-helpers.js");

      await setStorage({ enabled: true });
      expect(global.chrome.storage.local.set).toHaveBeenCalledWith({
        enabled: true,
      });
    });

    it("should handle storage errors gracefully", async () => {
      const { getStorage } =
        await import("../modules/shared/storage-helpers.js");

      global.chrome.storage.local.get.mockRejectedValue(
        new Error("Storage error")
      );

      const result = await getStorage({ enabled: false });
      expect(result.enabled).toBe(false); // Returns defaults on error
    });

    it("should register storage change listeners", async () => {
      const { onStorageChange } =
        await import("../modules/shared/storage-helpers.js");

      const callback = vi.fn();
      const unsubscribe = onStorageChange(callback);

      expect(global.chrome.storage.onChanged.addListener).toHaveBeenCalledWith(
        callback
      );

      unsubscribe();
      expect(
        global.chrome.storage.onChanged.removeListener
      ).toHaveBeenCalledWith(callback);
    });
  });

  describe("Module Loader", () => {
    let runtimeMessageListener;
    let storedPrefs;

    beforeEach(() => {
      storedPrefs = {
        debug: { enabled: true },
        contentFiltering: { mutedKeywords: [], caseSensitive: false },
        darkMode: { enabled: "light" },
        nagBlocking: { enabled: true },
        nsfwControls: { enabled: false, visibility: "show" },
        subredditOverrides: { mutedSubreddits: [] },
      };
      runtimeMessageListener = null;

      global.chrome = {
        storage: {
          local: {
            get: vi.fn((defaults) => {
              return Promise.resolve({ ...(defaults || {}), ...storedPrefs });
            }),
          },
        },
        runtime: {
          onMessage: {
            addListener: vi.fn((listener) => {
              runtimeMessageListener = listener;
            }),
          },
          sendMessage: vi.fn(),
        },
      };
      window.chrome = global.chrome;

      global.console = {
        log: vi.fn(),
        error: vi.fn(),
      };
      window.matchMedia = vi.fn(() => ({
        addEventListener: vi.fn(),
        matches: false,
        removeEventListener: vi.fn(),
      }));

      delete window.location;
      window.location = {
        pathname: "/",
      };
      document.documentElement.className = "";
      document.body.innerHTML = "";
    });

    it("should initialize and handle retained module refresh messages", async () => {
      document.body.innerHTML = `
        <div class="thing link" data-subreddit="pics">
          <a class="title">Visible title</a>
        </div>
      `;

      await import("../modules/loader.js");
      await flushAsyncWork();

      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining(
          "Module loader: Starting feature initialization"
        )
      );
      expect(console.log).toHaveBeenCalledWith(
        expect.stringContaining("Module loader: Loading core features")
      );
      expect(global.chrome.runtime.onMessage.addListener).toHaveBeenCalledWith(
        expect.any(Function)
      );

      const unknownResponse = vi.fn();
      expect(
        runtimeMessageListener({ type: "UNKNOWN_REFRESH" }, {}, unknownResponse)
      ).toBe(false);
      expect(unknownResponse).not.toHaveBeenCalled();

      storedPrefs.darkMode = { enabled: "dark" };
      const darkResponse = vi.fn();
      expect(
        runtimeMessageListener({ type: "REFRESH_DARK_MODE" }, {}, darkResponse)
      ).toBe(true);
      await flushAsyncWork();
      expect(document.body.classList.contains("orr-dark-mode")).toBe(true);
      expect(darkResponse).toHaveBeenCalledWith({ success: true });

      storedPrefs.subredditOverrides = { mutedSubreddits: ["pics"] };
      const filterResponse = vi.fn();
      const post = document.querySelector(".thing");
      post.className = "thing link";
      post.style.display = "";
      expect(
        runtimeMessageListener(
          { type: "REFRESH_SUBREDDIT_MUTING" },
          {},
          filterResponse
        )
      ).toBe(true);
      await flushAsyncWork();
      expect(post.classList.contains("orr-muted-subreddit")).toBe(true);
      expect(post.style.display).toBe("none");
      expect(filterResponse).toHaveBeenCalledWith({ success: true });
    });
  });

  describe("Storage Schema Integration", () => {
    it("should expose retained module defaults in the lean schema", () => {
      const defaults = globalThis.StorageSchema.DEFAULTS;

      expect(defaults.darkMode).toEqual({ enabled: "auto" });
      expect(defaults.nagBlocking).toEqual({ enabled: true });
      expect(defaults.contentFiltering).toEqual({
        mutedKeywords: [],
        caseSensitive: false,
      });
      expect(defaults.nsfwControls).toMatchObject({
        enabled: false,
        visibility: "show",
        allowedSubreddits: [],
      });
    });
  });

  describe("Build System", () => {
    it("should include modules directory in package", () => {
      const makefile = readRepoFile("Makefile");
      const buildScript = readRepoFile("scripts/build-package.js");

      expect(makefile).toContain(
        "package-stage: manifest.json rules.json src/ modules/"
      );
      expect(makefile).toContain(
        "package-stage-firefox: manifest.json rules.json src/ modules/"
      );
      expect(buildScript).toContain(
        'const DIRECTORIES_TO_COPY = ["src", "modules", "_locales"];'
      );
    });
  });

  describe("ESLint Configuration", () => {
    it("should support ES modules in modules/ directory", () => {
      const modulesOverride = eslintConfig.find((entry) =>
        entry.files?.includes("modules/**/*.js")
      );

      expect(modulesOverride).toBeDefined();
      expect(modulesOverride.languageOptions.sourceType).toBe("module");
      expect(modulesOverride.rules.strict).toBe("off");
      expect(modulesOverride.rules["no-implicit-globals"]).toBe("off");
    });
  });
});
