/**
 * Content Filtering Module
 * Basic subreddit muting and keyword title muting only.
 */

import { getStorage } from "../shared/storage-helpers.js";
import { $$ } from "../shared/dom-helpers.js";

function normalizeSubreddit(value) {
  return String(value || "")
    .trim()
    .replace(/^\/?r\//i, "")
    .toLowerCase();
}

function titleMatchesKeyword(title, keyword, caseSensitive) {
  if (!caseSensitive) {
    return title.toLowerCase().includes(keyword.toLowerCase());
  }
  return title.includes(keyword);
}

async function applySubredditMuting(prefs) {
  for (const post of $$(".orr-muted-subreddit")) {
    post.classList.remove("orr-muted-subreddit");
    if (post.style.display === "none") {
      post.style.display = "";
    }
  }

  const data =
    prefs ||
    (await getStorage({
      subredditOverrides: { mutedSubreddits: [] },
    }));
  const muted = new Set(
    (data.subredditOverrides?.mutedSubreddits || []).map(normalizeSubreddit)
  );

  if (muted.size === 0) {
    return;
  }

  for (const post of $$(".thing[data-subreddit]")) {
    const subreddit = normalizeSubreddit(post.getAttribute("data-subreddit"));
    if (subreddit && muted.has(subreddit)) {
      post.classList.add("orr-muted-subreddit");
      post.style.display = "none";
    }
  }
}

async function applyKeywordFiltering(prefs) {
  for (const post of $$(".orr-muted-keyword")) {
    post.classList.remove("orr-muted-keyword");
    post.removeAttribute("data-muted-keyword");
    if (post.style.display === "none") {
      post.style.display = "";
    }
  }

  const data =
    prefs ||
    (await getStorage({
      contentFiltering: { mutedKeywords: [], caseSensitive: false },
    }));
  const config = data.contentFiltering || {};
  const keywords = (config.mutedKeywords || [])
    .map((keyword) => String(keyword || "").trim())
    .filter(Boolean);

  if (keywords.length === 0) {
    return;
  }

  for (const post of $$(".thing.link, .thing[data-url]")) {
    const titleElement = post.querySelector("a.title");
    const title = titleElement?.textContent || "";
    const matched = keywords.find((keyword) =>
      titleMatchesKeyword(title, keyword, config.caseSensitive === true)
    );

    if (matched) {
      post.classList.add("orr-muted-keyword");
      post.setAttribute("data-muted-keyword", matched);
      post.style.display = "none";
    }
  }
}

async function applyAllFilters() {
  const prefs = await getStorage({
    subredditOverrides: { mutedSubreddits: [] },
    contentFiltering: { mutedKeywords: [], caseSensitive: false },
  });

  await Promise.all([
    applySubredditMuting(prefs),
    applyKeywordFiltering(prefs),
  ]);
}

export async function initFiltering() {
  try {
    await applyAllFilters();
  } catch (error) {
    console.error("[ORE] Content filtering initialization failed:", error);
  }
}

export { applyAllFilters, applyKeywordFiltering, applySubredditMuting };
