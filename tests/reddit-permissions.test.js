import { describe, it, expect, beforeEach, vi } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function executeClassicScript(relativePath) {
  const script = fs.readFileSync(
    path.join(__dirname, "..", relativePath),
    "utf8"
  );
  new Function(script)();
}

describe("Reddit permissions helper", () => {
  beforeEach(() => {
    globalThis.chrome = {
      permissions: {
        contains: vi.fn(() => Promise.resolve(true)),
        request: vi.fn(() => Promise.resolve(true)),
      },
    };
    globalThis.Logger = {
      warn: vi.fn(),
      error: vi.fn(),
    };
    delete globalThis.RedditPermissions;
    executeClassicScript("src/core/reddit-permissions.js");
  });

  it("defines the core Reddit origins required for redirecting", () => {
    expect(globalThis.RedditPermissions.REQUIRED_ORIGINS).toEqual([
      "*://reddit.com/*",
      "*://www.reddit.com/*",
      "*://new.reddit.com/*",
      "*://np.reddit.com/*",
      "*://nr.reddit.com/*",
      "*://ns.reddit.com/*",
      "*://amp.reddit.com/*",
      "*://i.reddit.com/*",
      "*://m.reddit.com/*",
      "https://old.reddit.com/*",
    ]);
  });

  it("checks Reddit access against the full origin list", async () => {
    const hasAccess = await globalThis.RedditPermissions.hasRequiredAccess();

    expect(hasAccess).toBe(true);
    expect(globalThis.chrome.permissions.contains).toHaveBeenCalledWith({
      origins: globalThis.RedditPermissions.REQUIRED_ORIGINS,
    });
  });

  it("returns false when required Reddit access is missing", async () => {
    globalThis.chrome.permissions.contains.mockResolvedValue(false);

    await expect(
      globalThis.RedditPermissions.hasRequiredAccess()
    ).resolves.toBe(false);
  });

  it("requests Reddit access against the full origin list", async () => {
    const granted = await globalThis.RedditPermissions.requestRequiredAccess();

    expect(granted).toBe(true);
    expect(globalThis.chrome.permissions.request).toHaveBeenCalledWith({
      origins: globalThis.RedditPermissions.REQUIRED_ORIGINS,
    });
  });

  it("fails open when the permissions API is unavailable", async () => {
    globalThis.chrome = {};
    delete globalThis.RedditPermissions;
    executeClassicScript("src/core/reddit-permissions.js");

    await expect(
      globalThis.RedditPermissions.hasRequiredAccess()
    ).resolves.toBe(true);
    await expect(
      globalThis.RedditPermissions.requestRequiredAccess()
    ).resolves.toBe(false);
  });

  it("keeps popup and options wired to supported helper methods", () => {
    const popupScript = fs.readFileSync(
      path.join(__dirname, "..", "src/pages/popup/popup.js"),
      "utf8"
    );
    const optionsScript = fs.readFileSync(
      path.join(__dirname, "..", "src/pages/options/options.js"),
      "utf8"
    );
    const uiScripts = `${popupScript}\n${optionsScript}`;

    expect(uiScripts).toContain("hasRequiredAccess");
    expect(uiScripts).toContain("requestRequiredAccess");
    expect(uiScripts).not.toContain("shouldShowPermissionNotice");
    expect(uiScripts).not.toContain("requestRedditPermissions");
  });
});
