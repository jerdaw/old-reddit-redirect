import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyNagBlocking,
  NAG_SELECTORS,
} from "../modules/core/nag-blocking.js";

let storedPrefs;

function setStoredPrefs(enabled) {
  storedPrefs = { nagBlocking: { enabled } };
}

function createChromeMock() {
  return {
    storage: {
      local: {
        get: vi.fn((defaults) =>
          Promise.resolve({
            ...defaults,
            nagBlocking: {
              ...defaults.nagBlocking,
              ...storedPrefs.nagBlocking,
            },
          })
        ),
      },
    },
  };
}

describe("Nag blocking module", () => {
  beforeEach(() => {
    document.body.className = "";
    document.body.innerHTML = "";
    setStoredPrefs(true);
    const chromeMock = createChromeMock();
    global.chrome = chromeMock;
    window.chrome = chromeMock;
  });

  it("adds the nag-blocking body class and hides matching elements", async () => {
    document.body.innerHTML = `
      <div id="login" class="login-required-popup"></div>
      <a id="premium-link" href="/premium">Premium</a>
      <div id="content" class="entry"></div>
    `;

    await applyNagBlocking();

    const login = document.querySelector("#login");
    const premiumLink = document.querySelector("#premium-link");
    const content = document.querySelector("#content");
    expect(document.body.classList.contains("orr-block-nags")).toBe(true);
    expect(login.classList.contains("orr-nag")).toBe(true);
    expect(login.style.display).toBe("none");
    expect(premiumLink.classList.contains("orr-nag")).toBe(true);
    expect(premiumLink.style.display).toBe("none");
    expect(content.classList.contains("orr-nag")).toBe(false);
    expect(content.style.display).toBe("");
  });

  it("clears previous nag state when disabled", async () => {
    setStoredPrefs(false);
    document.body.classList.add("orr-block-nags");
    document.body.innerHTML = `
      <div id="old" class="login-required-popup orr-nag" style="display: none"></div>
    `;

    await applyNagBlocking();

    const oldNag = document.querySelector("#old");
    expect(document.body.classList.contains("orr-block-nags")).toBe(false);
    expect(oldNag.classList.contains("orr-nag")).toBe(false);
    expect(oldNag.style.display).toBe("");
  });

  it("defaults to enabled when storage does not explicitly disable it", async () => {
    storedPrefs = { nagBlocking: {} };
    document.body.innerHTML =
      '<div id="login" class="login-required-popup"></div>';

    await applyNagBlocking();

    expect(document.body.classList.contains("orr-block-nags")).toBe(true);
    expect(document.querySelector("#login").style.display).toBe("none");
  });

  it("exports the retained selector set used by the module", () => {
    expect(NAG_SELECTORS).toEqual(
      expect.arrayContaining([
        ".login-required-popup",
        ".infobar.verify-email",
        'a[href*="/premium"]',
        ".app-download-prompt",
        ".recommended-subreddits",
      ])
    );
    expect(new Set(NAG_SELECTORS).size).toBe(NAG_SELECTORS.length);
  });

  it("continues applying other selectors if one query throws", async () => {
    document.body.innerHTML = `
      <div id="login" class="login-required-popup"></div>
      <a id="premium-link" href="/premium">Premium</a>
    `;
    const originalQuerySelectorAll =
      Document.prototype.querySelectorAll.bind(document);
    const querySelectorAll = vi
      .spyOn(document, "querySelectorAll")
      .mockImplementation((selector) => {
        if (selector === ".login-form-side") {
          throw new DOMException("Invalid selector");
        }
        return originalQuerySelectorAll(selector);
      });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    await expect(applyNagBlocking()).resolves.toBeUndefined();

    expect(querySelectorAll).toHaveBeenCalledWith(".login-form-side");
    expect(document.querySelector("#login").style.display).toBe("none");
    expect(document.querySelector("#premium-link").style.display).toBe("none");
    warn.mockRestore();
  });
});
