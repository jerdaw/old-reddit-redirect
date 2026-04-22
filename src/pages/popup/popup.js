"use strict";

(function () {
  // DOM elements
  const elements = {
    mainToggle: document.getElementById("main-toggle"),
    nsfwOverrideToggle: document.getElementById("nsfw-override-toggle"),
    statusText: document.getElementById("status-text"),
    redditPermissionNotice: document.getElementById("reddit-permission-notice"),
    requestRedditPermission: document.getElementById(
      "request-reddit-permission"
    ),
    redirectCount: document.getElementById("redirect-count"),
    totalCount: document.getElementById("total-count"),
    openOptions: document.getElementById("open-options"),
    reportBroken: document.getElementById("report-broken"),
    disableDuration: document.getElementById("disable-duration"),
    tempDisableSection: document.getElementById("temp-disable-section"),
    durationSection: document.getElementById("duration-section"),
    countdown: document.getElementById("countdown"),
    cancelTempDisable: document.getElementById("cancel-temp-disable"),
    tabToggleSection: document.getElementById("tab-toggle-section"),
    tabToggle: document.getElementById("tab-toggle"),
    shortcutHint: document.getElementById("shortcut-hint"),
    darkModeSelect: document.getElementById("dark-mode-select"),
    switchAllOld: document.getElementById("switch-all-old"),
    switchAllNew: document.getElementById("switch-all-new"),
  };

  function msg(key, substitutions) {
    return chrome.i18n.getMessage(key, substitutions) || key;
  }

  function applyDocumentLanguage() {
    document.documentElement.lang = "en";
  }

  function localizePage() {
    document.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria-label");
      const text = msg(key);
      if (text !== key) {
        el.setAttribute("aria-label", text);
      }
    });

    document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
      const key = el.getAttribute("data-i18n-alt");
      const text = msg(key);
      if (text !== key) {
        el.setAttribute("alt", text);
      }
    });

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const text = msg(key);
      if (text !== key) {
        el.textContent = text;
      }
    });
  }

  function openIssueReporter(type = "bug", details = {}) {
    const params = new URLSearchParams();
    const repoUrl = "https://github.com/jerdaw/old-reddit-enhanced/issues/new";

    if (type === "selector") {
      params.set("labels", "broken-selector");
      params.set(
        "title",
        `[Selector] Broken selector on ${details.pageType || "unknown page"}`
      );
      params.set(
        "body",
        [
          `**Page Type**: ${details.pageType || "N/A"}`,
          `**Url**: ${details.url || "N/A"}`,
          "",
          "**Description of breakage**:",
          "<!-- Describe what visual element is broken -->",
        ].join("\n")
      );
    } else {
      params.set("labels", "bug");
      params.set(
        "body",
        [
          "**Description**:",
          "<!-- Describe the bug -->",
          "",
          "**Steps to Reproduce**:",
          "1.",
          "2.",
          "3.",
          "",
          "**Expected Behavior**:",
          "",
          "**Actual Behavior**:",
        ].join("\n")
      );
    }

    window.open(`${repoUrl}?${params.toString()}`, "_blank");
  }

  let countdownInterval = null;

  /**
   * Handle Chrome API errors gracefully
   * Prevents "Unchecked runtime.lastError" warnings in console
   * @returns {void}
   */
  function handleLastError() {
    void chrome.runtime.lastError;
  }

  /**
   * Initialize popup
   */
  async function init() {
    applyDocumentLanguage();
    localizePage();
    await loadState();
    await loadStats();
    await loadShortcut();
    await loadDarkMode();
    await checkTabContext();
    attachListeners();
  }

  /**
   * Load current enabled state and temporary disable status
   */
  async function loadState() {
    const [enabled, nsfwRedirect, tempDisable] = await Promise.all([
      window.Storage.getEnabled(),
      window.Storage.getNsfwRedirect(),
      window.Storage.getTemporaryDisable(),
    ]);
    const nsfwOverrideEnabled = nsfwRedirect.enabled === true;

    elements.mainToggle.checked = enabled;
    elements.nsfwOverrideToggle.checked = nsfwOverrideEnabled;
    await updatePermissionNotice(enabled, nsfwOverrideEnabled);

    // Check if temporary disable is active
    if (tempDisable.active && tempDisable.expiresAt) {
      const remaining = new Date(tempDisable.expiresAt) - Date.now();
      if (remaining > 0) {
        showTempDisable();
        startCountdown();
      } else {
        await chrome.runtime.sendMessage({ type: "CANCEL_TEMP_DISABLE" });
      }
    }

    // Hide/show duration section based on whether any redirect mode is active
    elements.durationSection.hidden =
      tempDisable.active === true || (!enabled && !nsfwOverrideEnabled);
  }

  /**
   * Load statistics
   */
  async function loadStats() {
    const stats = await window.Storage.getStats();
    elements.redirectCount.textContent = stats.todayRedirects || 0;
    elements.totalCount.textContent = formatNumber(stats.totalRedirects || 0);

    // Render sparkline
    renderMiniSparkline(stats.weeklyHistory || []);
  }

  /**
   * Render mini sparkline in popup
   * @param {Array} history - Array of {date, count} objects
   */
  function renderMiniSparkline(history) {
    const container = document.getElementById("mini-sparkline");

    // Build data for last 7 days
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const entry = history.find((h) => h.date === dateStr);
      days.push({
        count: entry?.count || 0,
        isToday: i === 0,
      });
    }

    const hasData = days.some((d) => d.count > 0);
    const maxCount = Math.max(...days.map((d) => d.count), 1);

    container.replaceChildren();

    days.forEach((d) => {
      const bar = document.createElement("div");
      const height = hasData ? (d.count / maxCount) * 20 : 3; // Max 20px
      const barClass = d.count === 0 ? "empty" : d.isToday ? "today" : "";

      bar.className = `sparkline-bar ${barClass}`.trim();
      bar.style.height = `${Math.max(height, 3)}px`;
      container.appendChild(bar);
    });
  }

  /**
   * Format large numbers with commas
   */
  function formatNumber(num) {
    return num.toLocaleString();
  }

  function renderShortcutHint(keys) {
    elements.shortcutHint.replaceChildren();

    keys.forEach((key, index) => {
      const kbd = document.createElement("kbd");
      kbd.textContent = key;
      elements.shortcutHint.appendChild(kbd);

      if (index < keys.length - 1) {
        elements.shortcutHint.appendChild(document.createTextNode("+"));
      }
    });

    elements.shortcutHint.appendChild(
      document.createTextNode(msg("popup_toToggle"))
    );
  }

  function renderShortcutSettingsLink() {
    const link = document.createElement("a");
    link.href = "#";
    link.id = "set-shortcut";
    link.textContent = msg("popup_setShortcut");
    link.addEventListener("click", (e) => {
      e.preventDefault();
      openShortcutSettings();
    });

    elements.shortcutHint.replaceChildren(link);
  }

  /**
   * Load keyboard shortcut
   */
  async function loadShortcut() {
    chrome.commands.getAll((commands) => {
      handleLastError("getCommands");
      const toggleCommand = commands.find(
        (cmd) => cmd.name === "toggle-redirect"
      );

      if (toggleCommand && toggleCommand.shortcut) {
        renderShortcutHint(toggleCommand.shortcut.split("+"));
      } else {
        renderShortcutSettingsLink();
      }
    });
  }

  /**
   * Open browser shortcut settings page
   */
  function openShortcutSettings() {
    const isFirefox = typeof browser !== "undefined";
    const url = isFirefox ? "about:addons" : "chrome://extensions/shortcuts";
    chrome.tabs.create({ url }, () => {
      handleLastError("openShortcutSettings");
    });
  }

  /**
   * Check if current tab is a Reddit page and show tab toggle
   */
  async function checkTabContext() {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      handleLastError();
      if (tabs.length === 0) return;

      const tab = tabs[0];
      const isRedditTab = tab.url && /reddit\.com/.test(tab.url);
      const [enabled, nsfwRedirect, tempDisable, hasRequiredAccess] =
        await Promise.all([
          window.Storage.getEnabled(),
          window.Storage.getNsfwRedirect(),
          window.Storage.getTemporaryDisable(),
          typeof window.RedditPermissions?.hasRequiredAccess === "function"
            ? window.RedditPermissions.hasRequiredAccess()
            : Promise.resolve(true),
        ]);
      const hasActiveRedirectMode =
        (enabled === true || nsfwRedirect.enabled === true) &&
        tempDisable.active !== true &&
        hasRequiredAccess === true;

      // Only show tab toggle if some redirect mode is active and we're on Reddit
      elements.tabToggleSection.hidden = !isRedditTab || !hasActiveRedirectMode;

      if (isRedditTab && hasActiveRedirectMode) {
        // Check if this tab is disabled
        const response = await chrome.runtime.sendMessage({
          type: "CHECK_TAB_STATE",
          tabId: tab.id,
        });
        elements.tabToggle.checked = !response.disabled;
      }
    });
  }

  /**
   * Update status text
   */
  function updateStatusText(enabled, nsfwOverrideEnabled, hasRequiredAccess) {
    if (
      hasRequiredAccess === false &&
      (enabled === true || nsfwOverrideEnabled === true)
    ) {
      elements.statusText.textContent = msg("popup_statusNeedsRedditAccess");
      return;
    }

    elements.statusText.textContent = enabled
      ? msg("popup_statusRedirecting")
      : nsfwOverrideEnabled
        ? msg("popup_statusNsfwOnly")
        : msg("popup_statusDisabled");
  }

  async function updatePermissionNotice(enabled, nsfwOverrideEnabled) {
    const hasRequiredAccess =
      (await window.RedditPermissions?.hasRequiredAccess?.()) !== false;

    if (elements.redditPermissionNotice) {
      elements.redditPermissionNotice.hidden =
        hasRequiredAccess || (!enabled && !nsfwOverrideEnabled);
    }

    updateStatusText(enabled, nsfwOverrideEnabled, hasRequiredAccess);
    return hasRequiredAccess;
  }

  async function ensureRedditAccess(nextMainEnabled, nextNsfwEnabled) {
    if (!nextMainEnabled && !nextNsfwEnabled) {
      return true;
    }

    const hasRequiredAccess = await updatePermissionNotice(
      nextMainEnabled,
      nextNsfwEnabled
    );

    if (hasRequiredAccess) {
      return true;
    }

    const granted =
      (await window.RedditPermissions?.requestRequiredAccess?.()) === true;
    const refreshedAccess = await updatePermissionNotice(
      nextMainEnabled,
      nextNsfwEnabled
    );

    return granted && refreshedAccess;
  }

  /**
   * Handle main toggle change
   */
  async function handleMainToggle() {
    const enabled = elements.mainToggle.checked;
    const nsfwOverrideEnabled = elements.nsfwOverrideToggle.checked;

    if (enabled && !(await ensureRedditAccess(enabled, nsfwOverrideEnabled))) {
      elements.mainToggle.checked = false;
      await updatePermissionNotice(false, nsfwOverrideEnabled);
      elements.durationSection.hidden = !nsfwOverrideEnabled;
      await checkTabContext();
      return;
    }

    await window.Storage.setEnabled(enabled);
    await chrome.runtime.sendMessage({ type: "UPDATE_FRONTEND_RULES" });
    await updatePermissionNotice(enabled, nsfwOverrideEnabled);

    // Show/hide duration section
    elements.durationSection.hidden = !enabled && !nsfwOverrideEnabled;

    // Notify background to update badge
    chrome.runtime.sendMessage({
      type: "UPDATE_BADGE",
      enabled,
    });

    // Refresh tab toggle visibility
    await checkTabContext();
  }

  /**
   * Handle NSFW override toggle
   */
  async function handleNsfwOverrideToggle() {
    const enabled = elements.nsfwOverrideToggle.checked;
    const mainEnabled = elements.mainToggle.checked;

    if (enabled && !(await ensureRedditAccess(mainEnabled, enabled))) {
      elements.nsfwOverrideToggle.checked = false;
      await updatePermissionNotice(mainEnabled, false);
      elements.durationSection.hidden = !mainEnabled;
      await checkTabContext();
      return;
    }

    await window.Storage.setNsfwRedirect({ enabled });
    await updatePermissionNotice(mainEnabled, enabled);
    elements.durationSection.hidden = !mainEnabled && !enabled;

    chrome.runtime.sendMessage({ type: "UPDATE_BADGE" });
    await checkTabContext();
  }

  async function handleRequestRedditPermission() {
    await window.RedditPermissions?.requestRequiredAccess?.();
    const enabled = elements.mainToggle.checked;
    const nsfwOverrideEnabled = elements.nsfwOverrideToggle.checked;

    await updatePermissionNotice(enabled, nsfwOverrideEnabled);
    await chrome.runtime.sendMessage({ type: "UPDATE_FRONTEND_RULES" });
    chrome.runtime.sendMessage({ type: "UPDATE_BADGE" });
    await checkTabContext();
  }

  /**
   * Handle duration selection
   */
  async function handleDurationSelect() {
    const duration = parseInt(elements.disableDuration.value, 10);
    if (!duration) return;

    const expiresAt = new Date(Date.now() + duration).toISOString();

    await chrome.runtime.sendMessage({
      type: "SET_TEMP_DISABLE",
      duration,
      expiresAt,
    });

    // Reset dropdown
    elements.disableDuration.value = "";
    await loadState();
    await checkTabContext();
  }

  /**
   * Show temporary disable section
   */
  function showTempDisable() {
    elements.tempDisableSection.hidden = false;
    elements.durationSection.hidden = true;
  }

  /**
   * Hide temporary disable section
   */
  function hideTempDisable() {
    elements.tempDisableSection.hidden = true;
    elements.durationSection.hidden = false;
    clearInterval(countdownInterval);
  }

  /**
   * Start countdown timer
   */
  function startCountdown() {
    clearInterval(countdownInterval);
    updateCountdown();
    countdownInterval = setInterval(updateCountdown, 1000);
  }

  /**
   * Update countdown display
   */
  async function updateCountdown() {
    const tempDisable = await window.Storage.getTemporaryDisable();

    if (!tempDisable.active || !tempDisable.expiresAt) {
      hideTempDisable();
      return;
    }

    const remaining = new Date(tempDisable.expiresAt) - Date.now();

    if (remaining <= 0) {
      hideTempDisable();
      return;
    }

    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    elements.countdown.textContent = `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }

  /**
   * Cancel temporary disable
   */
  async function handleCancelTempDisable() {
    await chrome.runtime.sendMessage({ type: "CANCEL_TEMP_DISABLE" });
    hideTempDisable();
    await loadState();
    await checkTabContext();
  }

  /**
   * Handle tab toggle
   */
  async function handleTabToggle() {
    const enabled = elements.tabToggle.checked;

    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      handleLastError();
      if (tabs.length === 0) return;

      const tab = tabs[0];
      chrome.runtime.sendMessage({
        type: enabled ? "ENABLE_FOR_TAB" : "DISABLE_FOR_TAB",
        tabId: tab.id,
      });
    });
  }

  function handleOpenOptions() {
    chrome.runtime.openOptionsPage(() => {
      handleLastError();
    });
  }

  /**
   * Get current tab details and open reporter
   */
  function getTabDetailsAndReport() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      handleLastError();
      if (tabs.length === 0) {
        openIssueReporter("selector");
        return;
      }

      const tab = tabs[0];
      const isReddit = tab.url && /reddit\.com/.test(tab.url);

      openIssueReporter("selector", {
        url: tab.url,
        pageType: isReddit ? "Reddit" : "Other",
      });
    });
  }

  /**
   * Load dark mode preference
   */
  async function loadDarkMode() {
    const darkMode = await window.Storage.getDarkMode();
    elements.darkModeSelect.value = darkMode.enabled || "auto";
  }

  /**
   * Handle dark mode selection change
   */
  async function handleDarkModeChange() {
    const selected = elements.darkModeSelect.value;
    const darkMode = await window.Storage.getDarkMode();
    darkMode.enabled = selected;
    await window.Storage.setDarkMode(darkMode);

    // Notify all old.reddit.com tabs to update their dark mode
    chrome.tabs.query({ url: "*://old.reddit.com/*" }, (tabs) => {
      handleLastError();
      tabs.forEach((tab) => {
        chrome.tabs.sendMessage(tab.id, { type: "REFRESH_DARK_MODE" }, () => {
          // Ignore errors - tab might not have content script loaded
          void chrome.runtime.lastError;
        });
      });
    });
  }

  /**
   * Handle switch all tabs button click
   * @param {string} direction - "old" or "new"
   * @param {HTMLButtonElement} btn - The button element
   */
  async function handleSwitchAllTabs(direction, btn) {
    const messageType =
      direction === "old" ? "SWITCH_ALL_TABS_OLD" : "SWITCH_ALL_TABS_NEW";
    const originalText = btn.querySelector("span").textContent;

    btn.disabled = true;

    const response = await chrome.runtime.sendMessage({ type: messageType });
    const count = response?.count || 0;

    btn.querySelector("span").textContent =
      count > 0
        ? msg("popup_switchedTabs", [count.toString(), count === 1 ? "" : "s"])
        : msg("popup_noTabsToSwitch");

    setTimeout(() => {
      btn.querySelector("span").textContent = originalText;
      btn.disabled = false;
    }, 1500);
  }

  /**
   * Attach event listeners
   */
  function attachListeners() {
    elements.mainToggle.addEventListener("change", handleMainToggle);
    elements.nsfwOverrideToggle.addEventListener(
      "change",
      handleNsfwOverrideToggle
    );
    elements.disableDuration.addEventListener("change", handleDurationSelect);
    elements.cancelTempDisable.addEventListener(
      "click",
      handleCancelTempDisable
    );
    elements.tabToggle.addEventListener("change", handleTabToggle);
    elements.openOptions.addEventListener("click", handleOpenOptions);
    if (elements.reportBroken) {
      elements.reportBroken.addEventListener("click", () =>
        getTabDetailsAndReport()
      );
    }
    elements.darkModeSelect.addEventListener("change", handleDarkModeChange);
    elements.switchAllOld.addEventListener("click", () =>
      handleSwitchAllTabs("old", elements.switchAllOld)
    );
    elements.switchAllNew.addEventListener("click", () =>
      handleSwitchAllTabs("new", elements.switchAllNew)
    );
    if (elements.requestRedditPermission) {
      elements.requestRedditPermission.addEventListener(
        "click",
        handleRequestRedditPermission
      );
    }

    // Listen for storage changes to keep popup in sync (debounced for performance)
    let statsUpdateTimeout = null;
    let stateUpdateTimeout = null;

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local") {
        if (changes.stats) {
          // Debounce stats updates
          clearTimeout(statsUpdateTimeout);
          statsUpdateTimeout = setTimeout(() => {
            loadStats();
          }, 100);
        }
        if (
          changes.enabled ||
          changes.temporaryDisable ||
          changes.nsfwRedirect
        ) {
          // Debounce state updates
          clearTimeout(stateUpdateTimeout);
          stateUpdateTimeout = setTimeout(() => {
            loadState();
            checkTabContext();
          }, 50);
        }
      }
    });

    if (chrome.permissions?.onAdded?.addListener) {
      chrome.permissions.onAdded.addListener(() => {
        void loadState();
        void checkTabContext();
      });
    }

    if (chrome.permissions?.onRemoved?.addListener) {
      chrome.permissions.onRemoved.addListener(() => {
        void loadState();
        void checkTabContext();
      });
    }
  }

  // Initialize when DOM is loaded
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
