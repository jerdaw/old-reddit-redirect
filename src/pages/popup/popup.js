"use strict";

(function () {
  const elements = {
    mainToggle: document.getElementById("main-toggle"),
    nsfwOverrideToggle: document.getElementById("nsfw-override-toggle"),
    redditPermissionNotice: document.getElementById("reddit-permission-notice"),
    requestRedditPermission: document.getElementById(
      "request-reddit-permission"
    ),
    redirectCount: document.getElementById("redirect-count"),
    totalCount: document.getElementById("total-count"),
    openOptions: document.getElementById("open-options"),
    pauseSection: document.getElementById("pause-section"),
    pauseMinutes: document.getElementById("pause-minutes"),
    pauseRedirect: document.getElementById("pause-redirect"),
    tempDisableSection: document.getElementById("temp-disable-section"),
    countdown: document.getElementById("countdown"),
    cancelTempDisable: document.getElementById("cancel-temp-disable"),
    darkModeToggle: document.getElementById("dark-mode-toggle"),
    darkModeIcon: document.getElementById("dark-mode-icon"),
    darkModeLabel: document.getElementById("dark-mode-label"),
    switchAllOld: document.getElementById("switch-all-old"),
    switchAllNew: document.getElementById("switch-all-new"),
  };

  let countdownInterval = null;
  let currentDarkMode = "auto";
  const darkModeStates = {
    auto: { next: "light", icon: "A", label: "Auto" },
    light: { next: "dark", icon: "L", label: "Light" },
    dark: { next: "auto", icon: "D", label: "Dark" },
  };

  function ignoreLastError() {
    void chrome.runtime.lastError;
  }

  function formatNumber(value) {
    return Number(value || 0).toLocaleString();
  }

  function normalizePauseMinutes(value) {
    const minutes = Number.parseInt(value, 10);
    if (!Number.isFinite(minutes)) return 30;
    return Math.min(1440, Math.max(1, minutes));
  }

  async function sendRuntimeMessage(message) {
    return chrome.runtime.sendMessage(message).catch(() => null);
  }

  async function loadState() {
    const [enabled, nsfwRedirect, tempDisable] = await Promise.all([
      window.Storage.getEnabled(),
      window.Storage.getNsfwRedirect(),
      window.Storage.getTemporaryDisable(),
    ]);
    const nsfwEnabled = nsfwRedirect.enabled === true;

    elements.mainToggle.checked = enabled;
    elements.nsfwOverrideToggle.checked = nsfwEnabled;
    elements.pauseMinutes.value = String(
      normalizePauseMinutes((tempDisable.duration || 30 * 60 * 1000) / 60000)
    );
    elements.pauseSection.hidden =
      tempDisable.active === true || (!enabled && !nsfwEnabled);
    await updatePermissionNotice(enabled, nsfwEnabled);

    if (tempDisable.active && tempDisable.expiresAt) {
      const remaining = new Date(tempDisable.expiresAt).getTime() - Date.now();
      if (remaining > 0) {
        showTempDisable();
        startCountdown();
      } else {
        await sendRuntimeMessage({ type: "CANCEL_TEMP_DISABLE" });
      }
    } else {
      hideTempDisable();
    }
  }

  async function loadStats() {
    const stats = await window.Storage.getStats();
    elements.redirectCount.textContent = formatNumber(stats.todayRedirects);
    elements.totalCount.textContent = formatNumber(stats.totalRedirects);
  }

  async function loadDarkMode() {
    const darkMode = await window.Storage.getDarkMode();
    currentDarkMode = darkModeStates[darkMode.enabled]
      ? darkMode.enabled
      : "auto";
    renderDarkMode();
  }

  function renderDarkMode() {
    const state = darkModeStates[currentDarkMode];
    elements.darkModeIcon.textContent = state.icon;
    elements.darkModeLabel.textContent = state.label;
    elements.darkModeToggle.title = `Dark mode: ${state.label}`;
    elements.darkModeToggle.setAttribute(
      "aria-label",
      `Dark mode: ${state.label}. Click to switch to ${darkModeStates[state.next].label}.`
    );
  }

  async function updatePermissionNotice(enabled, nsfwEnabled) {
    if (!window.RedditPermissions?.shouldShowPermissionNotice) {
      elements.redditPermissionNotice.hidden = true;
      return;
    }

    const showNotice =
      (enabled || nsfwEnabled) &&
      (await window.RedditPermissions.shouldShowPermissionNotice());
    elements.redditPermissionNotice.hidden = !showNotice;
  }

  function showTempDisable() {
    elements.tempDisableSection.hidden = false;
    elements.pauseSection.hidden = true;
  }

  function hideTempDisable() {
    elements.tempDisableSection.hidden = true;
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
  }

  async function startCountdown() {
    const update = async () => {
      const tempDisable = await window.Storage.getTemporaryDisable();
      const remaining = new Date(tempDisable.expiresAt).getTime() - Date.now();
      if (!tempDisable.active || remaining <= 0) {
        hideTempDisable();
        await loadState();
        return;
      }

      const minutes = Math.floor(remaining / 60000);
      const seconds = Math.floor((remaining % 60000) / 1000);
      elements.countdown.textContent = `${minutes}:${String(seconds).padStart(
        2,
        "0"
      )}`;
    };

    await update();
    countdownInterval = setInterval(update, 1000);
  }

  async function notifyDarkModeChanged() {
    chrome.tabs.query({ url: "*://old.reddit.com/*" }, (tabs) => {
      for (const tab of tabs) {
        chrome.tabs.sendMessage(tab.id, { type: "REFRESH_DARK_MODE" }, () => {
          ignoreLastError();
        });
      }
    });
  }

  function attachListeners() {
    elements.mainToggle.addEventListener("change", async (event) => {
      await window.Storage.setEnabled(event.target.checked);
      await sendRuntimeMessage({ type: "UPDATE_FRONTEND_RULES" });
      await sendRuntimeMessage({ type: "UPDATE_BADGE" });
      await loadState();
    });

    elements.nsfwOverrideToggle.addEventListener("change", async (event) => {
      await window.Storage.setNsfwRedirect({ enabled: event.target.checked });
      await sendRuntimeMessage({ type: "UPDATE_FRONTEND_RULES" });
      await loadState();
    });

    elements.pauseRedirect.addEventListener("click", async () => {
      const minutes = normalizePauseMinutes(elements.pauseMinutes.value);
      elements.pauseMinutes.value = String(minutes);
      await sendRuntimeMessage({
        type: "SET_TEMP_DISABLE",
        duration: minutes * 60 * 1000,
      });
      await loadState();
    });

    elements.cancelTempDisable.addEventListener("click", async () => {
      await sendRuntimeMessage({ type: "CANCEL_TEMP_DISABLE" });
      hideTempDisable();
      await loadState();
    });

    elements.darkModeToggle.addEventListener("click", async () => {
      currentDarkMode = darkModeStates[currentDarkMode].next;
      renderDarkMode();
      await window.Storage.setDarkMode({ enabled: currentDarkMode });
      await notifyDarkModeChanged();
    });

    elements.switchAllOld.addEventListener("click", () => {
      sendRuntimeMessage({ type: "SWITCH_ALL_TABS_OLD" });
    });

    elements.switchAllNew.addEventListener("click", () => {
      sendRuntimeMessage({ type: "SWITCH_ALL_TABS_NEW" });
    });

    elements.openOptions.addEventListener("click", () => {
      chrome.runtime.openOptionsPage();
    });

    elements.requestRedditPermission.addEventListener("click", async () => {
      await window.RedditPermissions.requestRedditPermissions();
      await loadState();
    });
  }

  async function init() {
    await loadState();
    await loadStats();
    await loadDarkMode();
    attachListeners();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
