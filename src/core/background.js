"use strict";

if (typeof importScripts === "function") {
  importScripts(
    "logger.js",
    "reddit-permissions.js",
    "storage-schema.js",
    "storage-operations.js",
    "storage-migration.js",
    "storage.js",
    "nsfw-redirect.js"
  );
}

(function () {
  const RULESET_ID = "ruleset_1";
  const TEMP_DISABLE_ALARM = "tempDisableExpiry";
  const DEFAULT_PAUSE_DURATION_MS = 30 * 60 * 1000;
  const MIN_PAUSE_DURATION_MS = 60 * 1000;
  const MAX_PAUSE_DURATION_MS = 24 * 60 * 60 * 1000;
  const DYNAMIC_RULE_ID_BASE = 1000;

  const subredditNsfwCache = new Map();

  function handleLastError(context) {
    Logger.handleChromeError(context);
  }

  async function enableStaticRuleset() {
    await new Promise((resolve) => {
      chrome.declarativeNetRequest.updateEnabledRulesets(
        { enableRulesetIds: [RULESET_ID] },
        () => {
          handleLastError();
          resolve();
        }
      );
    });
  }

  async function disableStaticRuleset() {
    await new Promise((resolve) => {
      chrome.declarativeNetRequest.updateEnabledRulesets(
        { disableRulesetIds: [RULESET_ID] },
        () => {
          handleLastError();
          resolve();
        }
      );
    });
  }

  async function applyRedirectMode() {
    const enabled = await Storage.getEnabled();
    if (enabled === true) {
      await enableStaticRuleset();
      Logger.info("Redirect rules enabled");
    } else {
      await disableStaticRuleset();
      Logger.info("Redirect rules disabled");
    }
  }

  async function updateActionUi() {
    const [enabled, nsfwRedirectEnabled, tempDisable, stats] =
      await Promise.all([
        Storage.getEnabled(),
        Storage.isNsfwRedirectEnabled(),
        Storage.getTemporaryDisable(),
        Storage.getStats(),
      ]);
    const hasRequiredRedditAccess =
      (await globalThis.RedditPermissions?.hasRequiredAccess?.()) !== false;
    const nsfwOnlyMode =
      enabled !== true &&
      nsfwRedirectEnabled === true &&
      tempDisable?.active !== true;
    const missingSiteAccess =
      hasRequiredRedditAccess === false &&
      (enabled === true || nsfwOnlyMode === true);

    const color = missingSiteAccess
      ? "#ff9800"
      : enabled
        ? "#4CAF50"
        : nsfwOnlyMode
          ? "#ff9800"
          : "#d14343";
    const text = missingSiteAccess
      ? "!"
      : enabled
        ? ""
        : nsfwOnlyMode
          ? ""
          : "OFF";
    const title = missingSiteAccess
      ? "Old Reddit Enhanced needs Reddit site access"
      : enabled
        ? `Old Reddit Enhanced is ON\n${stats.todayRedirects} redirects today`
        : nsfwOnlyMode
          ? "Old Reddit Enhanced is in NSFW-only mode"
          : "Old Reddit Enhanced is OFF";

    chrome.action.setBadgeBackgroundColor({ color }, () => {
      handleLastError();
    });
    chrome.action.setBadgeText({ text }, () => {
      handleLastError();
    });
    chrome.action.setTitle({ title }, () => {
      handleLastError();
    });
  }

  async function toggleRedirect() {
    const enabled = await Storage.getEnabled();
    await Storage.setEnabled(!enabled);
    await applyRedirectMode();
    await updateActionUi();
  }

  async function trackRedirect(url) {
    try {
      const urlObj = new URL(url);
      if (urlObj.hostname !== "old.reddit.com") return;
      await Storage.incrementRedirectCount();
      await updateActionUi();
    } catch {
      // Invalid URL, ignore.
    }
  }

  function normalizePauseDuration(duration) {
    const value = Number(duration);
    if (!Number.isFinite(value)) return DEFAULT_PAUSE_DURATION_MS;
    return Math.min(
      MAX_PAUSE_DURATION_MS,
      Math.max(MIN_PAUSE_DURATION_MS, Math.round(value))
    );
  }

  async function setTemporaryDisable(duration = DEFAULT_PAUSE_DURATION_MS) {
    duration = normalizePauseDuration(duration);
    const enabled = await Storage.getEnabled();
    const expiresAt = new Date(Date.now() + duration).toISOString();

    await Storage.setTemporaryDisable({
      active: true,
      expiresAt,
      duration,
      restoreEnabled: enabled === true,
    });
    await Storage.setEnabled(false);
    await applyRedirectMode();
    await updateActionUi();

    chrome.alarms.create(TEMP_DISABLE_ALARM, {
      when: Date.now() + duration,
    });
  }

  async function cancelTemporaryDisable() {
    const tempDisable = await Storage.getTemporaryDisable();
    const restoreEnabled = tempDisable?.restoreEnabled === true;

    await Storage.setTemporaryDisable({
      active: false,
      expiresAt: null,
      duration: normalizePauseDuration(tempDisable?.duration),
      restoreEnabled: null,
    });
    await Storage.setEnabled(restoreEnabled);
    await applyRedirectMode();
    await updateActionUi();

    chrome.alarms.clear(TEMP_DISABLE_ALARM, () => {
      handleLastError();
    });
  }

  function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  async function updateSubredditRules() {
    const { whitelist } = await Storage.getSubredditOverrides();
    const existingRules = await new Promise((resolve) => {
      chrome.declarativeNetRequest.getDynamicRules((rules) => {
        handleLastError();
        resolve(rules || []);
      });
    });
    const existingIds = existingRules
      .filter((rule) => rule.id >= DYNAMIC_RULE_ID_BASE)
      .map((rule) => rule.id);

    if (existingIds.length > 0) {
      await new Promise((resolve) => {
        chrome.declarativeNetRequest.updateDynamicRules(
          { removeRuleIds: existingIds },
          () => {
            handleLastError();
            resolve();
          }
        );
      });
    }

    if (whitelist.length === 0) return;

    const newRules = whitelist.map((subreddit, index) => ({
      id: DYNAMIC_RULE_ID_BASE + index,
      priority: 2,
      action: { type: "allow" },
      condition: {
        regexFilter: `^https?://(?:www\\.)?reddit\\.com/r/${escapeRegex(subreddit)}(?:/|$)`,
        resourceTypes: ["main_frame"],
      },
    }));

    await new Promise((resolve) => {
      chrome.declarativeNetRequest.updateDynamicRules(
        { addRules: newRules },
        () => {
          handleLastError();
          resolve();
        }
      );
    });
  }

  function createContextMenus() {
    chrome.contextMenus.removeAll(() => {
      handleLastError();

      chrome.contextMenus.create(
        {
          id: "open-old-reddit",
          title: "Open in Old Reddit",
          contexts: ["link"],
          targetUrlPatterns: [
            "*://www.reddit.com/*",
            "*://reddit.com/*",
            "*://np.reddit.com/*",
            "*://new.reddit.com/*",
          ],
        },
        () => {
          handleLastError();
        }
      );

      chrome.contextMenus.create(
        {
          id: "whitelist-subreddit",
          title: "Keep on New Reddit",
          contexts: ["link"],
          targetUrlPatterns: ["*://www.reddit.com/r/*", "*://reddit.com/r/*"],
        },
        () => {
          handleLastError();
        }
      );

      chrome.contextMenus.create(
        {
          id: "mute-subreddit",
          title: "Mute this Subreddit",
          contexts: ["link"],
          targetUrlPatterns: [
            "*://old.reddit.com/r/*",
            "*://www.reddit.com/r/*",
            "*://reddit.com/r/*",
          ],
        },
        () => {
          handleLastError();
        }
      );
    });
  }

  chrome.contextMenus.onClicked.addListener(async (info) => {
    if (!info.linkUrl) return;

    let url;
    try {
      url = new URL(info.linkUrl);
    } catch {
      return;
    }

    if (info.menuItemId === "open-old-reddit") {
      url.hostname = "old.reddit.com";
      chrome.tabs.create({ url: url.toString() }, () => {
        handleLastError();
      });
      return;
    }

    const match = url.pathname.match(/\/r\/([^/?#]+)/);
    if (!match) return;

    const subreddit = match[1].toLowerCase();
    if (info.menuItemId === "whitelist-subreddit") {
      const overrides = await Storage.getSubredditOverrides();
      if (!overrides.whitelist.includes(subreddit)) {
        overrides.whitelist.push(subreddit);
        await Storage.setSubredditOverrides(overrides);
        await updateSubredditRules();
      }
    } else if (info.menuItemId === "mute-subreddit") {
      await Storage.addMutedSubreddit(subreddit);
      chrome.tabs.query({ url: "*://old.reddit.com/*" }, (tabs) => {
        for (const tab of tabs) {
          chrome.tabs.sendMessage(
            tab.id,
            { type: "REFRESH_SUBREDDIT_MUTING" },
            () => {
              void chrome.runtime.lastError;
            }
          );
        }
      });
    }
  });

  const ALLOWLISTED_PREFIXES = [
    "/media",
    "/mod",
    "/poll",
    "/settings",
    "/topics",
    "/vault",
    "/avatar",
    "/talk",
    "/coins",
    "/premium",
    "/predictions",
    "/rpan",
  ];

  async function getCachedSubredditNsfwState(subreddit) {
    const normalized = NsfwRedirect.normalizeSubredditName(subreddit);
    if (!normalized) return null;

    if (subredditNsfwCache.has(normalized)) {
      return subredditNsfwCache.get(normalized);
    }

    const aboutUrl = NsfwRedirect.buildSubredditAboutUrl(normalized);
    if (!aboutUrl) return null;

    try {
      const response = await fetch(aboutUrl, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        Logger.warn(
          `Failed to fetch subreddit metadata for r/${normalized}: ${response.status}`
        );
        return null;
      }

      const payload = await response.json();
      const isNsfw = NsfwRedirect.parseSubredditAboutPayload(payload);
      if (typeof isNsfw === "boolean") {
        subredditNsfwCache.set(normalized, isNsfw);
      }
      return isNsfw;
    } catch (error) {
      Logger.warn(`Failed to resolve NSFW state for r/${normalized}:`, error);
      return null;
    }
  }

  async function evaluateNsfwRedirectUrl(url) {
    const featureEnabled = await Storage.isNsfwRedirectEnabled();
    const eligible = NsfwRedirect.isEligibleSubredditUrl(url);
    const subreddit = eligible
      ? NsfwRedirect.extractSubredditFromUrl(url)
      : null;

    if (!eligible || featureEnabled !== true) {
      return {
        featureEnabled,
        eligible,
        subreddit,
        subredditIsNsfw: null,
        redirectUrl: null,
        shouldRedirect: false,
      };
    }

    const subredditIsNsfw = await getCachedSubredditNsfwState(subreddit);
    return {
      featureEnabled,
      eligible: true,
      subreddit,
      subredditIsNsfw,
      redirectUrl:
        subredditIsNsfw === true ? NsfwRedirect.buildOldRedditUrl(url) : null,
      shouldRedirect: featureEnabled === true && subredditIsNsfw === true,
    };
  }

  async function maybeRedirectNsfwSubredditTab(tabId, url) {
    const evaluation = await evaluateNsfwRedirectUrl(url);
    const temporaryDisable = await Storage.getTemporaryDisable();
    const shouldRedirect = NsfwRedirect.shouldRedirectForNsfwSubreddit({
      tempDisableActive: temporaryDisable?.active === true,
      tabDisabled: false,
      featureEnabled: evaluation.featureEnabled,
      subredditIsNsfw: evaluation.subredditIsNsfw,
    });

    if (shouldRedirect && evaluation.redirectUrl && typeof tabId === "number") {
      await chrome.tabs.update(tabId, { url: evaluation.redirectUrl });
    }

    return { ...evaluation, shouldRedirect };
  }

  async function switchAllTabsToOld() {
    const tabs = await chrome.tabs.query({
      url: [
        "*://www.reddit.com/*",
        "*://reddit.com/*",
        "*://new.reddit.com/*",
        "*://np.reddit.com/*",
      ],
    });

    let count = 0;
    for (const tab of tabs) {
      try {
        const url = new URL(tab.url);
        if (ALLOWLISTED_PREFIXES.some((p) => url.pathname.startsWith(p))) {
          continue;
        }
        if (url.pathname.startsWith("/gallery/")) {
          url.pathname = url.pathname.replace(/^\/gallery\//, "/comments/");
        }
        url.hostname = "old.reddit.com";
        await chrome.tabs.update(tab.id, { url: url.toString() });
        count++;
      } catch {
        // Skip invalid tab URLs.
      }
    }
    return count;
  }

  async function switchAllTabsToNew() {
    const tabs = await chrome.tabs.query({ url: ["*://old.reddit.com/*"] });

    let count = 0;
    for (const tab of tabs) {
      try {
        const url = new URL(tab.url);
        url.hostname = "www.reddit.com";
        await chrome.tabs.update(tab.id, { url: url.toString() });
        count++;
      } catch {
        // Skip invalid tab URLs.
      }
    }
    return count;
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    (async () => {
      try {
        switch (message.type) {
          case "UPDATE_BADGE":
            await updateActionUi();
            sendResponse({ success: true });
            break;

          case "SET_TEMP_DISABLE":
            await setTemporaryDisable(message.duration);
            sendResponse({ success: true });
            break;

          case "CANCEL_TEMP_DISABLE":
            await cancelTemporaryDisable();
            sendResponse({ success: true });
            break;

          case "UPDATE_SUBREDDIT_RULES":
          case "UPDATE_FRONTEND_RULES":
            await updateSubredditRules();
            await applyRedirectMode();
            sendResponse({ success: true });
            break;

          case "CHECK_NSFW_SUBREDDIT_REDIRECT": {
            const result = await maybeRedirectNsfwSubredditTab(
              sender.tab?.id,
              message.url
            );
            sendResponse(result);
            break;
          }

          case "CHECK_NSFW_REDIRECT_URL": {
            const result = await evaluateNsfwRedirectUrl(message.url);
            sendResponse(result);
            break;
          }

          case "SWITCH_ALL_TABS_OLD": {
            const count = await switchAllTabsToOld();
            sendResponse({ count });
            break;
          }

          case "SWITCH_ALL_TABS_NEW": {
            const count = await switchAllTabsToNew();
            sendResponse({ count });
            break;
          }

          default:
            sendResponse({ error: "Unknown message type" });
        }
      } catch (error) {
        sendResponse({ error: error.message });
      }
    })();

    return true;
  });

  chrome.commands.onCommand.addListener((command) => {
    if (command === "toggle-redirect") {
      void toggleRedirect();
    }
  });

  chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === TEMP_DISABLE_ALARM) {
      await cancelTemporaryDisable();
    }
  });

  chrome.webNavigation.onCompleted.addListener(
    async (details) => {
      if (details.frameId === 0) {
        await trackRedirect(details.url);
      }
    },
    { url: [{ hostEquals: "old.reddit.com" }] }
  );

  chrome.runtime.onInstalled.addListener(async (details) => {
    await Storage.migrateFromLegacy();
    await Storage.initialize();
    await updateSubredditRules();
    await applyRedirectMode();
    await updateActionUi();
    createContextMenus();

    if (details.reason === "install") {
      const complete = await Storage.get("onboardingComplete", false);
      if (!complete) {
        chrome.tabs.create({ url: "src/pages/onboarding/onboarding.html" });
      }
    }

    const tempDisable = await Storage.getTemporaryDisable();
    if (tempDisable.active && tempDisable.expiresAt) {
      const remaining = new Date(tempDisable.expiresAt) - Date.now();
      if (remaining > 0) {
        chrome.alarms.create(TEMP_DISABLE_ALARM, {
          when: Date.now() + remaining,
        });
      } else {
        await cancelTemporaryDisable();
      }
    }
  });

  chrome.runtime.onStartup.addListener(async () => {
    await updateSubredditRules();
    await applyRedirectMode();
    await updateActionUi();

    const tempDisable = await Storage.getTemporaryDisable();
    if (tempDisable.active && tempDisable.expiresAt) {
      const remaining = new Date(tempDisable.expiresAt) - Date.now();
      if (remaining > 0) {
        chrome.alarms.create(TEMP_DISABLE_ALARM, {
          when: Date.now() + remaining,
        });
      } else {
        await cancelTemporaryDisable();
      }
    }
  });

  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (
      area === "local" &&
      (changes.stats ||
        changes.enabled ||
        changes.nsfwRedirect ||
        changes.temporaryDisable)
    ) {
      await updateActionUi();
    }
  });

  if (chrome.permissions?.onAdded?.addListener) {
    chrome.permissions.onAdded.addListener(() => {
      void updateActionUi();
    });
  }

  if (chrome.permissions?.onRemoved?.addListener) {
    chrome.permissions.onRemoved.addListener(() => {
      void updateActionUi();
    });
  }
})();
