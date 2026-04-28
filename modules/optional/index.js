/**
 * Optional Features Orchestrator
 * Only NSFW visibility controls remain optional.
 */

import { getStorage } from "../shared/storage-helpers.js";
import { debugLog } from "../shared/debug-helpers.js";

export async function initOptionalFeatures() {
  try {
    const prefs = await getStorage({
      nsfwControls: { enabled: false },
    });

    if (!prefs.nsfwControls?.enabled) {
      debugLog("[ORE] No optional features enabled");
      return;
    }

    debugLog("[ORE] Loading NSFW controls");
    const { initNsfwControls } = await import("./nsfw-controls.js");
    await initNsfwControls();
  } catch (error) {
    console.error("[ORE] Optional features initialization failed:", error);
  }
}
