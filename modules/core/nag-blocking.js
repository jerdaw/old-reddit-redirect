/**
 * Nag Blocking Module
 * One maintained selector set behind a single enabled toggle.
 */

import { getStorage } from "../shared/storage-helpers.js";
import { $$ } from "../shared/dom-helpers.js";

const NAG_SELECTORS = [
  ".login-required-popup",
  ".login-form-side",
  ".modal-dialog.login-popup",
  "#login_login-main",
  ".cover-overlay",
  ".login-popup-overlay",
  ".tooltip.login-required",
  ".infobar.verify-email",
  ".newsletterbar",
  ".email-collection",
  "#newsletter-signup",
  ".user-info .verify-email-cta",
  ".gold-accent",
  ".premium-banner",
  ".gold-banner-wrap",
  "#gold-promo",
  ".sidecontentbox .premium-cta",
  'a[href*="/premium"]',
  ".native-banner-ad",
  ".premium-tooltip",
  ".app-download-prompt",
  ".mobile-app-banner",
  ".get-app-banner",
  "#app-download-splash",
  ".download-app-button",
  ".mobile-web-redirect",
  '[data-ai-generated="true"]',
  "[data-testid*='ai']",
  ".ai-overview",
  ".ai-answer",
  ".ai-summary",
  ".generated-content",
  '[aria-label*="AI-generated"]',
  '[aria-label*="AI answer"]',
  ".search-ai-answer",
  ".ai-comment",
  ".trending-subreddits",
  "#trending-posts",
  ".trending-communities",
  '[data-type="trending"]',
  ".recommended-communities",
  ".recommended-subreddits",
  ".subreddit-recommendations",
  "[data-recommendation-type]",
  ".community-highlights",
  ".featured-content",
  ".community-spotlight",
  ".highlighted-post",
  ".more-posts-you-may-like",
  ".recommended-posts",
  '[data-context="recommended"]',
  ".recommended-feed",
];

async function applyNagBlocking() {
  const prefs = await getStorage({ nagBlocking: { enabled: true } });
  const enabled = prefs.nagBlocking?.enabled !== false;

  for (const element of $$(".orr-nag")) {
    element.classList.remove("orr-nag");
    if (element.style.display === "none") {
      element.style.display = "";
    }
  }

  document.body.classList.toggle("orr-block-nags", enabled);
  if (!enabled) {
    return;
  }

  for (const selector of NAG_SELECTORS) {
    for (const element of $$(selector)) {
      element.classList.add("orr-nag");
      element.style.display = "none";
    }
  }
}

export async function initNagBlocking() {
  try {
    await applyNagBlocking();
  } catch (error) {
    console.error("[ORE] Nag blocking initialization failed:", error);
  }
}

export { applyNagBlocking, NAG_SELECTORS };
