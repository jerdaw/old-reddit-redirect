/**
 * Lean core module loader.
 *
 * The extension now keeps page features intentionally small: theme handling,
 * single-toggle nag blocking, basic subreddit/title filtering, and optional
 * NSFW visibility controls.
 */

import { applyAllFilters, initFiltering } from "./core/content-filtering.js";
import { applyDarkMode, initDarkMode } from "./core/dark-mode.js";
import { applyNagBlocking, initNagBlocking } from "./core/nag-blocking.js";
import { applyNsfwControls } from "./optional/nsfw-controls.js";
import { initOptionalFeatures } from "./optional/index.js";
import { debugLog } from "./shared/debug-helpers.js";

const REFRESH_HANDLERS = {
  REFRESH_CONTENT_FILTERING: applyAllFilters,
  REFRESH_DARK_MODE: applyDarkMode,
  REFRESH_NAG_BLOCKING: applyNagBlocking,
  REFRESH_NSFW_CONTROLS: applyNsfwControls,
  REFRESH_SUBREDDIT_MUTING: applyAllFilters,
};

export async function initializeFeatures() {
  try {
    debugLog("[ORE] Module loader: Starting feature initialization");
    debugLog("[ORE] Module loader: Loading core features");

    await Promise.all([
      initDarkMode(),
      initNagBlocking(),
      initFiltering(),
      initOptionalFeatures(),
    ]);

    debugLog("[ORE] Module loader: Initialization complete");
  } catch (error) {
    console.error("[ORE] Module loader: Initialization failed:", error);
    try {
      chrome.runtime.sendMessage({
        type: "MODULE_LOAD_ERROR",
        module: "loader",
        error: error.message,
        stack: error.stack,
      });
    } catch (msgError) {
      console.error("[ORE] Module loader: Failed to report error:", msgError);
    }
    throw error;
  }
}

function handleRefreshMessage(message, _sender, sendResponse) {
  const handler = REFRESH_HANDLERS[message?.type];
  if (!handler) {
    return false;
  }

  (async () => {
    try {
      await handler();
      sendResponse?.({ success: true });
    } catch (error) {
      console.error("[ORE] Module loader: Refresh failed:", error);
      sendResponse?.({ error: error.message });
    }
  })();

  return true;
}

function registerRefreshHandlers() {
  if (!chrome.runtime?.onMessage?.addListener) {
    return;
  }

  chrome.runtime.onMessage.addListener(handleRefreshMessage);
}

function cleanupAllModules() {
  debugLog("[ORE] Module loader: Cleaning up event listeners and observers");
  if (!window.orrCleanup || !Array.isArray(window.orrCleanup)) {
    return;
  }

  for (const cleanup of window.orrCleanup) {
    try {
      cleanup();
    } catch (error) {
      console.error("[ORE] Module loader: Cleanup error:", error);
    }
  }
  window.orrCleanup = [];
}

registerRefreshHandlers();

window.addEventListener("beforeunload", cleanupAllModules);
window.addEventListener("pagehide", cleanupAllModules);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeFeatures);
} else {
  initializeFeatures();
}
