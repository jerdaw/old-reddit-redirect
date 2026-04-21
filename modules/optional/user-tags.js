/**
 * User Tags Module
 * Allows tagging users with custom labels and colors
 */

import { getStorage, setStorage } from "../shared/storage-helpers.js";
import { $$ } from "../shared/dom-helpers.js";

// Available tag colors
const TAG_COLORS = [
  "#ff4500", // Reddit orange
  "#0079d3", // Blue
  "#46d160", // Green
  "#ff8b60", // Light orange
  "#7193ff", // Light blue
  "#ffd635", // Yellow
  "#ff66ac", // Pink
  "#9147ff", // Purple
  "#00d5fa", // Cyan
  "#cccccc", // Gray
  "#ff0000", // Red
  "#00ff00", // Bright green
];

// Current open dialog reference
let currentTagDialog = null;
let currentEscapeHandler = null;

/**
 * Check if user tags feature is enabled
 * @returns {Promise<boolean>} True if user tags are enabled
 */
async function isUserTagsEnabled() {
  const prefs = await getStorage({ userTags: { enabled: true } });
  return prefs.userTags?.enabled !== false;
}

/**
 * Get tag for a username
 * @param {string} username - Username to retrieve tag for
 * @returns {Promise<Object|null>} Tag object or null if not found
 */
async function getUserTag(username) {
  const prefs = await getStorage({ userTags: { tags: {} } });
  return prefs.userTags?.tags?.[username] || null;
}

/**
 * Set tag for a username
 * @param {string} username - Username to tag
 * @param {Object} tag - Tag object with text and color properties
 * @returns {Promise<void>}
 */
async function setUserTag(username, tag) {
  const prefs = await getStorage({ userTags: { tags: {} } });
  const tags = prefs.userTags?.tags || {};
  tags[username] = tag;
  await setStorage({ userTags: { ...prefs.userTags, tags } });
}

/**
 * Delete tag for a username
 * @param {string} username - Username to remove tag from
 * @returns {Promise<void>}
 */
async function deleteUserTag(username) {
  const prefs = await getStorage({ userTags: { tags: {} } });
  const tags = prefs.userTags?.tags || {};
  delete tags[username];
  await setStorage({ userTags: { ...prefs.userTags, tags } });
}

/**
 * Show tag button next to username
 * @param {Element} authorElement - Author element to add button next to
 * @param {string} username - Username being tagged
 */
function showTagButton(authorElement, username) {
  // Check if button already exists
  const next = authorElement.nextElementSibling;
  if (next && next.classList.contains("orr-tag-btn")) return;

  const button = document.createElement("button");
  button.className = "orr-tag-btn";
  button.textContent = "🏷️";
  button.title = "Tag user";
  button.dataset.username = username;

  button.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    showTagDialog(username);
  });

  authorElement.parentNode.insertBefore(button, authorElement.nextSibling);
}

/**
 * Show tag badge next to username
 * @param {Element} authorElement - Author element to add badge next to
 * @param {string} username - Username being tagged
 * @param {Object} tag - Tag object with text and color properties
 */
function showTagBadge(authorElement, username, tag) {
  // Check if badge already exists
  const next = authorElement.nextElementSibling;
  if (next && next.classList.contains("orr-user-tag")) return;

  const badge = document.createElement("span");
  badge.className = "orr-user-tag";
  badge.textContent = tag.text;
  badge.style.backgroundColor = tag.color;
  badge.dataset.username = username;
  badge.title = "Click to edit tag";

  badge.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    showTagDialog(username, tag);
  });

  authorElement.parentNode.insertBefore(badge, authorElement.nextSibling);
}

/**
 * Close the tag dialog and cleanup
 */
function closeTagDialog() {
  if (currentEscapeHandler) {
    document.removeEventListener("keydown", currentEscapeHandler);
    currentEscapeHandler = null;
  }
  if (currentTagDialog) {
    const overlay = document.querySelector(".orr-tag-dialog-overlay");
    if (overlay) overlay.remove();
    currentTagDialog.remove();
    currentTagDialog = null;
  }
}

/**
 * Refresh tags for a username by removing old tags and re-applying
 * @param {string} username - Username to refresh tags for
 * @returns {Promise<void>}
 */
async function refreshUsernameTags(username) {
  // Remove old tags/buttons
  $$(`[data-username="${username}"]`).forEach((el) => {
    if (
      el.classList.contains("orr-tag-btn") ||
      el.classList.contains("orr-user-tag")
    ) {
      el.remove();
    }
  });

  // Re-apply tags
  await applyUserTags();
}

/**
 * Show tag dialog for editing or creating a user tag
 * @param {string} username - Username to tag
 * @param {Object|null} existingTag - Existing tag object or null for new tag
 */
function showTagDialog(username, existingTag = null) {
  // Close any existing dialog
  closeTagDialog();

  // Create overlay
  const overlay = document.createElement("div");
  overlay.className = "orr-tag-dialog-overlay";

  // Create dialog
  const dialog = document.createElement("div");
  dialog.className = "orr-tag-dialog";

  const header = document.createElement("div");
  header.className = "orr-tag-dialog-header";

  const title = document.createElement("h3");
  title.textContent = `Tag User: u/${username}`;

  const closeButton = document.createElement("button");
  closeButton.className = "orr-tag-dialog-close";
  closeButton.type = "button";
  closeButton.textContent = "×";

  header.append(title, closeButton);

  const body = document.createElement("div");
  body.className = "orr-tag-dialog-body";

  const textLabel = document.createElement("label");
  textLabel.appendChild(
    document.createTextNode("Tag Text (max 50 characters)")
  );

  const input = document.createElement("input");
  input.type = "text";
  input.id = "orr-tag-text";
  input.maxLength = 50;
  input.placeholder = "e.g., Friend, Expert, etc.";
  input.value = existingTag ? existingTag.text : "";
  textLabel.appendChild(input);

  const colorLabel = document.createElement("label");
  colorLabel.appendChild(document.createTextNode("Color"));

  const colorPicker = document.createElement("div");
  colorPicker.className = "orr-color-picker";

  TAG_COLORS.forEach((color) => {
    const button = document.createElement("button");
    button.className = "orr-color-option";
    if (existingTag && existingTag.color === color) {
      button.classList.add("selected");
    }
    button.type = "button";
    button.dataset.color = color;
    button.style.background = color;
    button.title = color;
    colorPicker.appendChild(button);
  });

  colorLabel.appendChild(colorPicker);
  body.append(textLabel, colorLabel);

  const footer = document.createElement("div");
  footer.className = "orr-tag-dialog-footer";

  const saveButton = document.createElement("button");
  saveButton.className = "orr-tag-save";
  saveButton.type = "button";
  saveButton.textContent = "Save Tag";
  footer.appendChild(saveButton);

  let deleteBtn = null;
  if (existingTag) {
    deleteBtn = document.createElement("button");
    deleteBtn.className = "orr-tag-delete";
    deleteBtn.type = "button";
    deleteBtn.textContent = "Remove Tag";
    footer.appendChild(deleteBtn);
  }

  const cancelButton = document.createElement("button");
  cancelButton.className = "orr-tag-cancel";
  cancelButton.type = "button";
  cancelButton.textContent = "Cancel";
  footer.appendChild(cancelButton);

  dialog.append(header, body, footer);

  // Append to body
  document.body.appendChild(overlay);
  document.body.appendChild(dialog);
  currentTagDialog = dialog;

  input.focus();

  // Selected color (default to first color if no existing tag)
  let selectedColor = existingTag ? existingTag.color : TAG_COLORS[0];

  // Color picker event handlers
  dialog.querySelectorAll(".orr-color-option").forEach((btn) => {
    btn.addEventListener("click", () => {
      // Remove selected class from all
      dialog
        .querySelectorAll(".orr-color-option")
        .forEach((b) => b.classList.remove("selected"));

      // Add selected class to clicked button
      btn.classList.add("selected");
      selectedColor = btn.dataset.color;
    });
  });

  // Save button
  saveButton.addEventListener("click", async () => {
    const text = input.value.trim();
    if (!text) {
      alert("Please enter tag text");
      return;
    }

    await setUserTag(username, { text, color: selectedColor });
    closeTagDialog();
    refreshUsernameTags(username);
  });

  // Delete button
  if (deleteBtn) {
    deleteBtn.addEventListener("click", async () => {
      if (!confirm(`Remove tag for u/${username}?`)) return;

      await deleteUserTag(username);
      closeTagDialog();
      refreshUsernameTags(username);
    });
  }

  // Cancel button
  cancelButton.addEventListener("click", () => {
    closeTagDialog();
  });

  closeButton.addEventListener("click", () => {
    closeTagDialog();
  });

  // Click overlay to close
  overlay.addEventListener("click", () => {
    closeTagDialog();
  });

  // Escape key to close
  currentEscapeHandler = (e) => {
    if (e.key === "Escape") {
      closeTagDialog();
    }
  };
  document.addEventListener("keydown", currentEscapeHandler);
}

/**
 * Apply user tags to all author elements on the page
 * @returns {Promise<void>}
 */
async function applyUserTags() {
  try {
    const enabled = await isUserTagsEnabled();
    if (!enabled) return;

    // Find all .author elements that haven't been processed
    const authors = $$(".author:not(.orr-tagged)");

    for (const author of authors) {
      const username = author.textContent.trim();
      if (!username) continue;

      // Mark as processed
      author.classList.add("orr-tagged");

      // Check if user has a tag
      const tag = await getUserTag(username);

      if (tag) {
        showTagBadge(author, username, tag);
      } else {
        showTagButton(author, username);
      }
    }
  } catch (error) {
    console.error("[ORE] Error applying user tags:", error);
  }
}

/**
 * Initialize user tags module
 * @returns {Promise<void>}
 */
export async function initUserTags() {
  try {
    await applyUserTags();
  } catch (error) {
    console.error("[ORE] User tags initialization failed:", error);
  }
}

/**
 * Export applyUserTags for mutation observer
 */
export { applyUserTags };
