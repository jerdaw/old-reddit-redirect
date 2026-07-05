import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyNsfwControls } from "../modules/optional/nsfw-controls.js";

const defaultControls = {
  enabled: false,
  visibility: "show",
  blurIntensity: 10,
  revealOnHover: true,
  showWarning: true,
  allowedSubreddits: [],
};

let storedControls;

function setStoredControls(overrides = {}) {
  storedControls = { ...defaultControls, ...overrides };
}

function createChromeMock() {
  return {
    storage: {
      local: {
        get: vi.fn((defaults) =>
          Promise.resolve({
            ...defaults,
            nsfwControls: {
              ...defaults.nsfwControls,
              ...storedControls,
            },
          })
        ),
      },
    },
  };
}

function setPath(pathname) {
  window.history.pushState({}, "", pathname);
}

function nsfwPost({
  id,
  subreddit = "pics",
  classes = "thing over18",
  dataNsfw = false,
  thumbnailClass = "thumbnail",
} = {}) {
  const dataNsfwAttribute = dataNsfw ? ' data-nsfw="true"' : "";
  return `
    <div id="${id}" class="${classes}" data-subreddit="${subreddit}"${dataNsfwAttribute}>
      <a class="${thumbnailClass}" href="/r/${subreddit}/comments/abc/title/"></a>
      <a class="title">Post title</a>
    </div>
  `;
}

describe("NSFW controls module", () => {
  beforeEach(() => {
    vi.useRealTimers();
    document.documentElement.style.removeProperty("--orr-nsfw-blur");
    document.body.className = "";
    document.body.innerHTML = "";
    setPath("/");
    setStoredControls();
    const chromeMock = createChromeMock();
    global.chrome = chromeMock;
    window.chrome = chromeMock;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("clears existing NSFW state when controls are disabled", async () => {
    setStoredControls({ enabled: false, visibility: "hide" });
    document.body.classList.add(
      "orr-nsfw-blur",
      "orr-nsfw-hide",
      "orr-nsfw-reveal-hover"
    );
    document.body.innerHTML = `
      <div
        id="post"
        class="thing over18 orr-nsfw-blurred orr-nsfw-hidden orr-nsfw-allowed"
        style="display: none"
      ></div>
      <div id="allowed" class="thing over18 orr-nsfw-allowed"></div>
    `;

    await applyNsfwControls();

    const post = document.querySelector("#post");
    const allowed = document.querySelector("#allowed");
    expect(document.body.className).toBe("");
    expect(post.classList.contains("orr-nsfw-blurred")).toBe(false);
    expect(post.classList.contains("orr-nsfw-hidden")).toBe(false);
    expect(post.classList.contains("orr-nsfw-allowed")).toBe(false);
    expect(allowed.classList.contains("orr-nsfw-allowed")).toBe(false);
    expect(post.style.display).toBe("");
  });

  it("removes warning overlays when controls are disabled after blurring", async () => {
    setStoredControls({
      enabled: true,
      visibility: "blur",
      showWarning: true,
    });
    document.body.innerHTML = nsfwPost({ id: "nsfw" });

    await applyNsfwControls();
    expect(document.querySelectorAll(".orr-nsfw-warning")).toHaveLength(1);

    setStoredControls({ enabled: false, visibility: "show" });
    await applyNsfwControls();

    expect(document.querySelectorAll(".orr-nsfw-warning")).toHaveLength(0);
    expect(
      document.querySelector("#nsfw").classList.contains("orr-nsfw-blurred")
    ).toBe(false);
  });

  it("blurs NSFW posts and creates warning overlays", async () => {
    setStoredControls({
      enabled: true,
      visibility: "blur",
      blurIntensity: 14,
      revealOnHover: true,
      showWarning: true,
    });
    document.body.innerHTML = [
      nsfwPost({ id: "nsfw", subreddit: "movies" }),
      nsfwPost({ id: "safe", classes: "thing", subreddit: "movies" }),
    ].join("");

    await applyNsfwControls();

    const post = document.querySelector("#nsfw");
    const safe = document.querySelector("#safe");
    expect(document.body.classList.contains("orr-nsfw-blur")).toBe(true);
    expect(document.body.classList.contains("orr-nsfw-reveal-hover")).toBe(
      true
    );
    expect(
      document.documentElement.style.getPropertyValue("--orr-nsfw-blur")
    ).toBe("14px");
    expect(post.classList.contains("orr-nsfw-blurred")).toBe(true);
    expect(post.style.display).toBe("");
    expect(post.querySelectorAll(".orr-nsfw-warning")).toHaveLength(1);
    expect(safe.classList.contains("orr-nsfw-blurred")).toBe(false);
  });

  it("hides NSFW posts in hide mode", async () => {
    setStoredControls({ enabled: true, visibility: "hide" });
    document.body.innerHTML = nsfwPost({
      id: "nsfw",
      classes: "thing",
      dataNsfw: true,
    });

    await applyNsfwControls();

    const post = document.querySelector("#nsfw");
    expect(document.body.classList.contains("orr-nsfw-hide")).toBe(true);
    expect(post.classList.contains("orr-nsfw-hidden")).toBe(true);
    expect(post.classList.contains("orr-nsfw-blurred")).toBe(false);
    expect(post.style.display).toBe("none");
  });

  it("bypasses controls on an allowed current subreddit", async () => {
    setPath("/r/Art/");
    setStoredControls({
      enabled: true,
      visibility: "blur",
      allowedSubreddits: ["art"],
    });
    document.body.classList.add("orr-nsfw-blur");
    document.body.innerHTML = `
      <div id="post" class="thing over18 orr-nsfw-blurred" style="display: none"></div>
    `;

    await applyNsfwControls();

    const post = document.querySelector("#post");
    expect(document.body.classList.contains("orr-nsfw-blur")).toBe(false);
    expect(post.classList.contains("orr-nsfw-blurred")).toBe(false);
    expect(post.classList.contains("orr-nsfw-hidden")).toBe(false);
    expect(post.style.display).toBe("");
  });

  it("allows individual posts from allowlisted subreddits", async () => {
    setStoredControls({
      enabled: true,
      visibility: "blur",
      allowedSubreddits: ["art"],
    });
    document.body.innerHTML = [
      nsfwPost({ id: "allowed", subreddit: "Art" }),
      nsfwPost({ id: "blocked", subreddit: "gaming" }),
    ].join("");

    await applyNsfwControls();

    const allowed = document.querySelector("#allowed");
    const blocked = document.querySelector("#blocked");
    expect(allowed.classList.contains("orr-nsfw-allowed")).toBe(true);
    expect(allowed.classList.contains("orr-nsfw-blurred")).toBe(false);
    expect(blocked.classList.contains("orr-nsfw-blurred")).toBe(true);
  });

  it("does not create warnings when warnings are disabled", async () => {
    setStoredControls({
      enabled: true,
      visibility: "blur",
      showWarning: false,
    });
    document.body.innerHTML = nsfwPost({ id: "nsfw" });

    await applyNsfwControls();

    expect(document.querySelectorAll(".orr-nsfw-warning")).toHaveLength(0);
  });

  it("temporarily reveals a post when its warning is clicked", async () => {
    vi.useFakeTimers();
    setStoredControls({
      enabled: true,
      visibility: "blur",
      showWarning: true,
    });
    document.body.innerHTML = nsfwPost({ id: "nsfw" });

    await applyNsfwControls();

    const post = document.querySelector("#nsfw");
    post.querySelector(".orr-nsfw-warning").click();

    expect(post.classList.contains("orr-nsfw-revealed")).toBe(true);

    vi.advanceTimersByTime(10000);

    expect(post.classList.contains("orr-nsfw-revealed")).toBe(false);
  });

  it("does not add duplicate warning overlays on refresh", async () => {
    setStoredControls({
      enabled: true,
      visibility: "blur",
      showWarning: true,
    });
    document.body.innerHTML = nsfwPost({ id: "nsfw" });

    await applyNsfwControls();
    await applyNsfwControls();

    expect(document.querySelectorAll(".orr-nsfw-warning")).toHaveLength(1);
  });
});
