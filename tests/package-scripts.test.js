import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { listZipEntries } from "../scripts/zip-utils.js";

const repoRoot = process.cwd();
const testRoot = path.join(repoRoot, "build", "test-package-scripts");
const stageDir = path.join(testRoot, "stage");
const firefoxStageDir = path.join(testRoot, "stage-firefox");
const zipPath = path.join(testRoot, "old-reddit-enhanced-test.zip");

function runNodeScript(scriptPath, args = []) {
  execFileSync("node", [scriptPath, ...args], {
    cwd: repoRoot,
    stdio: "pipe",
  });
}

describe.sequential("package scripts", () => {
  beforeEach(() => {
    fs.rmSync(testRoot, { recursive: true, force: true });
  });

  afterEach(() => {
    fs.rmSync(testRoot, { recursive: true, force: true });
  });

  it("stages the extension payload with required files", () => {
    runNodeScript("scripts/build-package.js", [
      "--target",
      "chrome",
      "--stage-dir",
      stageDir,
    ]);

    expect(fs.existsSync(path.join(stageDir, "manifest.json"))).toBe(true);
    expect(
      fs.existsSync(path.join(stageDir, "_locales", "en", "messages.json"))
    ).toBe(true);
    expect(fs.existsSync(path.join(stageDir, "img", "icon128.png"))).toBe(true);
    expect(fs.existsSync(path.join(stageDir, "docs"))).toBe(false);
    expect(fs.existsSync(path.join(stageDir, "scripts"))).toBe(false);
  });

  it("stages a Firefox manifest without Chrome-only permissions", () => {
    runNodeScript("scripts/build-package.js", [
      "--target",
      "firefox",
      "--stage-dir",
      firefoxStageDir,
    ]);

    const manifest = JSON.parse(
      fs.readFileSync(path.join(firefoxStageDir, "manifest.json"), "utf8")
    );

    expect(manifest.background).toEqual({
      scripts: [
        "src/core/logger.js",
        "src/core/reddit-permissions.js",
        "src/core/storage-schema.js",
        "src/core/storage-operations.js",
        "src/core/storage-migration.js",
        "src/core/storage.js",
        "src/core/nsfw-redirect.js",
        "src/core/background.js",
      ],
    });
    expect(manifest.background.service_worker).toBeUndefined();
    expect(
      manifest.background.scripts.every((scriptPath) =>
        fs.existsSync(path.join(firefoxStageDir, scriptPath))
      )
    ).toBe(true);
    expect(manifest.permissions).not.toContain("offscreen");
    expect(manifest.browser_specific_settings.gecko).toEqual({
      id: "{9063c2e9-e07c-4c2c-9646-cfe7ca8d0498}",
      strict_min_version: "130.0",
    });
    expect(
      manifest.browser_specific_settings.gecko.data_collection_permissions
    ).toBeUndefined();
    expect(manifest.browser_specific_settings.gecko_android).toBeUndefined();
    expect(manifest.host_permissions).toEqual(
      expect.arrayContaining([
        "*://reddit.com/*",
        "*://i.redd.it/*",
        "*://preview.redd.it/*",
      ])
    );
    expect(manifest.content_scripts.every((entry) => !("type" in entry))).toBe(
      true
    );
  });

  it("builds a zip and verifies the packaged contents", () => {
    runNodeScript("scripts/build-package.js", [
      "--target",
      "chrome",
      "--stage-dir",
      stageDir,
      "--zip",
      zipPath,
    ]);
    runNodeScript("scripts/check-package.js", [
      "--stage-dir",
      stageDir,
      "--zip",
      zipPath,
    ]);

    const entries = listZipEntries(zipPath);
    expect(entries).toContain("manifest.json");
    expect(entries).toContain("_locales/en/messages.json");
    expect(entries).toContain("src/pages/popup/popup.html");
    expect(entries.some((entry) => entry.startsWith("docs/"))).toBe(false);
    expect(entries).not.toContain("package-lock.json");
  });
});
