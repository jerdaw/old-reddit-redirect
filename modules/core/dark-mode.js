/**
 * Dark Mode Module
 * Keeps the theme surface to auto, light, and dark.
 */

import { getStorage } from "../shared/storage-helpers.js";

let colorSchemeMediaQuery = null;
let colorSchemeHandler = null;

function shouldUseDark(mode) {
  if (mode === "dark") {
    return true;
  }
  if (mode === "light") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

async function applyDarkMode() {
  const prefs = await getStorage({
    darkMode: { enabled: "auto" },
  });
  const mode = ["auto", "light", "dark"].includes(prefs.darkMode?.enabled)
    ? prefs.darkMode.enabled
    : "auto";
  const dark = shouldUseDark(mode);

  document.documentElement.classList.remove("orr-dark-mode");
  document.body.classList.remove("orr-dark-mode");

  if (dark) {
    document.body.classList.add("orr-dark-mode");
  }

  try {
    localStorage.setItem("ore-theme-cache", dark ? "dark" : "light");
  } catch {
    // localStorage can be unavailable in private or restricted contexts.
  }
}

function watchColorScheme() {
  colorSchemeMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
  colorSchemeHandler = async () => {
    const prefs = await getStorage({ darkMode: { enabled: "auto" } });
    if ((prefs.darkMode?.enabled || "auto") === "auto") {
      await applyDarkMode();
    }
  };
  colorSchemeMediaQuery.addEventListener("change", colorSchemeHandler);
}

function cleanup() {
  if (colorSchemeMediaQuery && colorSchemeHandler) {
    colorSchemeMediaQuery.removeEventListener("change", colorSchemeHandler);
  }
  colorSchemeMediaQuery = null;
  colorSchemeHandler = null;
}

export async function initDarkMode() {
  try {
    await applyDarkMode();
    watchColorScheme();

    if (!window.orrCleanup) window.orrCleanup = [];
    window.orrCleanup.push(cleanup);
  } catch (error) {
    console.error("[ORE] Dark mode initialization failed:", error);
  }
}

export { applyDarkMode };
