"use strict";

(function () {
  const elements = {
    toggleRedirect: document.getElementById("toggle-redirect"),
    redditPermissionNotice: document.getElementById("reddit-permission-notice"),
    requestRedditPermission: document.getElementById(
      "request-reddit-permission"
    ),
    nsfwRedirectEnabled: document.getElementById("nsfw-redirect-enabled"),
    whitelistInput: document.getElementById("whitelist-input"),
    addWhitelist: document.getElementById("add-whitelist"),
    whitelist: document.getElementById("whitelist"),
    totalRedirects: document.getElementById("total-redirects"),
    todayRedirects: document.getElementById("today-redirects"),
    clearStats: document.getElementById("clear-stats"),
    darkMode: document.getElementById("dark-mode"),
    nagBlockingEnabled: document.getElementById("nag-blocking-enabled"),
    mutedSubredditInput: document.getElementById("muted-subreddit-input"),
    addMutedSubreddit: document.getElementById("add-muted-subreddit"),
    mutedList: document.getElementById("muted-list"),
    keywordInput: document.getElementById("keyword-input"),
    addKeyword: document.getElementById("add-keyword"),
    caseSensitive: document.getElementById("case-sensitive"),
    keywordList: document.getElementById("keyword-list"),
    nsfwControlsEnabled: document.getElementById("nsfw-controls-enabled"),
    nsfwVisibility: document.getElementById("nsfw-visibility"),
    toast: document.getElementById("toast"),
  };

  let subredditOverrides = { whitelist: [], mutedSubreddits: [] };
  let contentFiltering = { mutedKeywords: [], caseSensitive: false };

  function normalizeSubreddit(value) {
    return String(value || "")
      .trim()
      .replace(/^\/?r\//i, "")
      .toLowerCase();
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.hidden = false;
    setTimeout(() => {
      elements.toast.hidden = true;
    }, 1800);
  }

  async function sendRuntimeMessage(message) {
    return chrome.runtime.sendMessage(message).catch(() => null);
  }

  function renderList(container, items, onRemove) {
    container.replaceChildren();
    for (const item of items) {
      const li = document.createElement("li");
      const span = document.createElement("span");
      const button = document.createElement("button");

      span.textContent = item;
      button.type = "button";
      button.className = "remove-pill";
      button.textContent = "Remove";
      button.addEventListener("click", () => onRemove(item));

      li.append(span, button);
      container.appendChild(li);
    }
  }

  async function updatePermissionNotice() {
    if (!window.RedditPermissions?.hasRequiredAccess) {
      elements.redditPermissionNotice.hidden = true;
      return;
    }

    elements.redditPermissionNotice.hidden =
      await window.RedditPermissions.hasRequiredAccess();
  }

  async function loadState() {
    const [
      enabled,
      stats,
      nsfwRedirect,
      darkMode,
      nagBlocking,
      overrides,
      filtering,
      nsfwControls,
    ] = await Promise.all([
      window.Storage.getEnabled(),
      window.Storage.getStats(),
      window.Storage.getNsfwRedirect(),
      window.Storage.getDarkMode(),
      window.Storage.getNagBlocking(),
      window.Storage.getSubredditOverrides(),
      window.Storage.getContentFiltering(),
      window.Storage.getNsfwControls(),
    ]);

    elements.toggleRedirect.checked = enabled;
    elements.todayRedirects.textContent = Number(
      stats.todayRedirects || 0
    ).toLocaleString();
    elements.totalRedirects.textContent = Number(
      stats.totalRedirects || 0
    ).toLocaleString();
    elements.nsfwRedirectEnabled.checked = nsfwRedirect.enabled === true;
    elements.darkMode.value = darkMode.enabled || "auto";
    elements.nagBlockingEnabled.checked = nagBlocking.enabled !== false;

    subredditOverrides = {
      whitelist: overrides.whitelist || [],
      mutedSubreddits: overrides.mutedSubreddits || [],
    };
    renderSubredditLists();

    contentFiltering = {
      mutedKeywords: filtering.mutedKeywords || [],
      caseSensitive: filtering.caseSensitive === true,
    };
    elements.caseSensitive.checked = contentFiltering.caseSensitive;
    renderKeywordList();

    elements.nsfwControlsEnabled.checked = nsfwControls.enabled === true;
    elements.nsfwVisibility.value = nsfwControls.visibility || "show";

    await updatePermissionNotice();
  }

  function renderSubredditLists() {
    renderList(
      elements.whitelist,
      subredditOverrides.whitelist,
      async (item) => {
        subredditOverrides.whitelist = subredditOverrides.whitelist.filter(
          (subreddit) => subreddit !== item
        );
        await window.Storage.setSubredditOverrides(subredditOverrides);
        await sendRuntimeMessage({ type: "UPDATE_SUBREDDIT_RULES" });
        renderSubredditLists();
      }
    );

    renderList(
      elements.mutedList,
      subredditOverrides.mutedSubreddits,
      async (item) => {
        subredditOverrides.mutedSubreddits =
          subredditOverrides.mutedSubreddits.filter(
            (subreddit) => subreddit !== item
          );
        await window.Storage.setSubredditOverrides(subredditOverrides);
        notifyContentScripts("REFRESH_SUBREDDIT_MUTING");
        renderSubredditLists();
      }
    );
  }

  function renderKeywordList() {
    renderList(
      elements.keywordList,
      contentFiltering.mutedKeywords,
      async (item) => {
        contentFiltering.mutedKeywords = contentFiltering.mutedKeywords.filter(
          (keyword) => keyword !== item
        );
        await window.Storage.setContentFiltering(contentFiltering);
        notifyContentScripts("REFRESH_CONTENT_FILTERING");
        renderKeywordList();
      }
    );
  }

  function attachListeners() {
    elements.toggleRedirect.addEventListener("change", async (event) => {
      await window.Storage.setEnabled(event.target.checked);
      await sendRuntimeMessage({ type: "UPDATE_FRONTEND_RULES" });
      await sendRuntimeMessage({ type: "UPDATE_BADGE" });
      await updatePermissionNotice();
    });

    elements.requestRedditPermission.addEventListener("click", async () => {
      await window.RedditPermissions.requestRequiredAccess();
      await updatePermissionNotice();
    });

    elements.nsfwRedirectEnabled.addEventListener("change", async (event) => {
      await window.Storage.setNsfwRedirect({ enabled: event.target.checked });
      await sendRuntimeMessage({ type: "UPDATE_FRONTEND_RULES" });
    });

    elements.addWhitelist.addEventListener("click", async () => {
      const subreddit = normalizeSubreddit(elements.whitelistInput.value);
      if (!subreddit || subredditOverrides.whitelist.includes(subreddit))
        return;
      subredditOverrides.whitelist.push(subreddit);
      elements.whitelistInput.value = "";
      await window.Storage.setSubredditOverrides(subredditOverrides);
      await sendRuntimeMessage({ type: "UPDATE_SUBREDDIT_RULES" });
      renderSubredditLists();
    });

    elements.clearStats.addEventListener("click", async () => {
      await window.Storage.clearStats();
      await loadState();
      showToast("Counters reset.");
    });

    elements.darkMode.addEventListener("change", async (event) => {
      await window.Storage.setDarkMode({ enabled: event.target.value });
      notifyContentScripts("REFRESH_DARK_MODE");
    });

    elements.nagBlockingEnabled.addEventListener("change", async (event) => {
      await window.Storage.setNagBlocking({ enabled: event.target.checked });
      notifyContentScripts("REFRESH_NAG_BLOCKING");
    });

    elements.addMutedSubreddit.addEventListener("click", async () => {
      const subreddit = normalizeSubreddit(elements.mutedSubredditInput.value);
      if (
        !subreddit ||
        subredditOverrides.mutedSubreddits.includes(subreddit)
      ) {
        return;
      }
      subredditOverrides.mutedSubreddits.push(subreddit);
      elements.mutedSubredditInput.value = "";
      await window.Storage.setSubredditOverrides(subredditOverrides);
      notifyContentScripts("REFRESH_SUBREDDIT_MUTING");
      renderSubredditLists();
    });

    elements.addKeyword.addEventListener("click", async () => {
      const keyword = elements.keywordInput.value.trim();
      if (!keyword || contentFiltering.mutedKeywords.includes(keyword)) return;
      contentFiltering.mutedKeywords.push(keyword);
      elements.keywordInput.value = "";
      await window.Storage.setContentFiltering(contentFiltering);
      notifyContentScripts("REFRESH_CONTENT_FILTERING");
      renderKeywordList();
    });

    elements.caseSensitive.addEventListener("change", async (event) => {
      contentFiltering.caseSensitive = event.target.checked;
      await window.Storage.setContentFiltering(contentFiltering);
      notifyContentScripts("REFRESH_CONTENT_FILTERING");
    });

    elements.nsfwControlsEnabled.addEventListener("change", async (event) => {
      const nsfwControls = await window.Storage.getNsfwControls();
      await window.Storage.setNsfwControls({
        ...nsfwControls,
        enabled: event.target.checked,
      });
      notifyContentScripts("REFRESH_NSFW_CONTROLS");
    });

    elements.nsfwVisibility.addEventListener("change", async (event) => {
      const nsfwControls = await window.Storage.getNsfwControls();
      await window.Storage.setNsfwControls({
        ...nsfwControls,
        visibility: event.target.value,
      });
      notifyContentScripts("REFRESH_NSFW_CONTROLS");
    });
  }

  function notifyContentScripts(type) {
    chrome.tabs.query({ url: "*://old.reddit.com/*" }, (tabs) => {
      for (const tab of tabs) {
        chrome.tabs.sendMessage(tab.id, { type }, () => {
          void chrome.runtime.lastError;
        });
      }
    });
  }

  async function init() {
    await loadState();
    attachListeners();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
