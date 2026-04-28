/**
 * Lean core module loader.
 *
 * The extension now keeps page features intentionally small: theme handling,
 * single-toggle nag blocking, basic subreddit/title filtering, and optional
 * NSFW visibility controls.
 */

import { debugLog } from "./shared/debug-helpers.js";

export async function initializeFeatures() {
  try {
    debugLog("[ORE] Module loader: Starting feature initialization");
    debugLog("[ORE] Module loader: Loading core features");

    const { initDarkMode } = await import("./core/dark-mode.js");
    const { initNagBlocking } = await import("./core/nag-blocking.js");
    const { initFiltering } = await import("./core/content-filtering.js");
    const { initOptionalFeatures } = await import("./optional/index.js");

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

window.addEventListener("beforeunload", cleanupAllModules);
window.addEventListener("pagehide", cleanupAllModules);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeFeatures);
} else {
  initializeFeatures();
}
