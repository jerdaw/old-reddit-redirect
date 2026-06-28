import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyAllFilters,
  applyKeywordFiltering,
  applySubredditMuting,
} from "../modules/core/content-filtering.js";

const defaultPrefs = {
  subredditOverrides: { mutedSubreddits: [] },
  contentFiltering: { mutedKeywords: [], caseSensitive: false },
};

let storedPrefs;

function setStoredPrefs(overrides = {}) {
  storedPrefs = {
    subredditOverrides: {
      ...defaultPrefs.subredditOverrides,
      ...overrides.subredditOverrides,
    },
    contentFiltering: {
      ...defaultPrefs.contentFiltering,
      ...overrides.contentFiltering,
    },
  };
}

function createChromeMock() {
  return {
    storage: {
      local: {
        get: vi.fn((defaults) =>
          Promise.resolve({
            ...defaults,
            ...storedPrefs,
            subredditOverrides: {
              ...defaults.subredditOverrides,
              ...storedPrefs.subredditOverrides,
            },
            contentFiltering: {
              ...defaults.contentFiltering,
              ...storedPrefs.contentFiltering,
            },
          })
        ),
      },
    },
  };
}

function post({
  id,
  subreddit,
  title,
  link = true,
  dataUrl = "https://old.reddit.com/r/test/comments/abc/example/",
}) {
  const classes = ["thing"];
  if (link) {
    classes.push("link");
  }

  const dataUrlAttribute = dataUrl ? ` data-url="${dataUrl}"` : "";
  return `
    <div id="${id}" class="${classes.join(" ")}" data-subreddit="${subreddit}"${dataUrlAttribute}>
      <a class="title">${title}</a>
    </div>
  `;
}

describe("Content filtering module", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    setStoredPrefs();
    const chromeMock = createChromeMock();
    global.chrome = chromeMock;
    window.chrome = chromeMock;
  });

  it("hides muted subreddits case-insensitively", async () => {
    setStoredPrefs({
      subredditOverrides: { mutedSubreddits: ["/r/Pics"] },
    });
    document.body.innerHTML = [
      post({ id: "muted", subreddit: "pics", title: "Sunset" }),
      post({ id: "visible", subreddit: "javascript", title: "Release" }),
    ].join("");

    await applySubredditMuting();

    const muted = document.querySelector("#muted");
    const visible = document.querySelector("#visible");
    expect(muted.classList.contains("orr-muted-subreddit")).toBe(true);
    expect(muted.style.display).toBe("none");
    expect(visible.classList.contains("orr-muted-subreddit")).toBe(false);
    expect(visible.style.display).toBe("");
  });

  it("hides link posts whose title contains a muted keyword", async () => {
    setStoredPrefs({
      contentFiltering: { mutedKeywords: ["spoiler"], caseSensitive: false },
    });
    document.body.innerHTML = [
      post({ id: "muted", subreddit: "television", title: "Finale SPOILER" }),
      post({ id: "visible", subreddit: "television", title: "Episode guide" }),
    ].join("");

    await applyKeywordFiltering();

    const muted = document.querySelector("#muted");
    const visible = document.querySelector("#visible");
    expect(muted.classList.contains("orr-muted-keyword")).toBe(true);
    expect(muted.getAttribute("data-muted-keyword")).toBe("spoiler");
    expect(muted.style.display).toBe("none");
    expect(visible.classList.contains("orr-muted-keyword")).toBe(false);
  });

  it("checks data-url posts even when they are not link posts", async () => {
    setStoredPrefs({
      contentFiltering: { mutedKeywords: ["spoiler"], caseSensitive: false },
    });
    document.body.innerHTML = post({
      id: "muted",
      subreddit: "movies",
      title: "spoiler discussion",
      link: false,
    });

    await applyKeywordFiltering();

    const muted = document.querySelector("#muted");
    expect(muted.classList.contains("orr-muted-keyword")).toBe(true);
    expect(muted.style.display).toBe("none");
  });

  it("respects case-sensitive keyword matching", async () => {
    setStoredPrefs({
      contentFiltering: { mutedKeywords: ["Spoiler"], caseSensitive: true },
    });
    document.body.innerHTML = [
      post({ id: "lowercase", subreddit: "movies", title: "spoiler thread" }),
      post({ id: "exact", subreddit: "movies", title: "Spoiler thread" }),
    ].join("");

    await applyKeywordFiltering();

    expect(
      document
        .querySelector("#lowercase")
        .classList.contains("orr-muted-keyword")
    ).toBe(false);
    expect(
      document.querySelector("#exact").classList.contains("orr-muted-keyword")
    ).toBe(true);
  });

  it("leaves posts visible when filter lists are empty", async () => {
    document.body.innerHTML = post({
      id: "visible",
      subreddit: "pics",
      title: "spoiler",
    });

    await applyAllFilters();

    const visible = document.querySelector("#visible");
    expect(visible.className).toBe("thing link");
    expect(visible.style.display).toBe("");
    expect(visible.hasAttribute("data-muted-keyword")).toBe(false);
  });

  it("clears prior muted state before refreshing filters", async () => {
    setStoredPrefs({
      subredditOverrides: { mutedSubreddits: ["pics"] },
      contentFiltering: { mutedKeywords: ["spoiler"], caseSensitive: false },
    });
    document.body.innerHTML = post({
      id: "post",
      subreddit: "pics",
      title: "spoiler",
    });

    await applyAllFilters();

    setStoredPrefs();
    await applyAllFilters();

    const refreshed = document.querySelector("#post");
    expect(refreshed.classList.contains("orr-muted-subreddit")).toBe(false);
    expect(refreshed.classList.contains("orr-muted-keyword")).toBe(false);
    expect(refreshed.hasAttribute("data-muted-keyword")).toBe(false);
    expect(refreshed.style.display).toBe("");
  });
});
