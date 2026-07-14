import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { listZipEntries } from "../scripts/zip-utils.js";
import { createSmokePacket } from "../scripts/prepare-smoke-packet.js";
import eslintConfig from "../eslint.config.js";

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

  it("keeps linked worktrees out of repository-wide lint", () => {
    const ignoredPaths = eslintConfig.flatMap((entry) => entry.ignores || []);
    expect(ignoredPaths).toContain(".worktrees/**");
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
      data_collection_permissions: {
        required: ["none"],
      },
    });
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

  it("creates a no-release Chrome and Firefox smoke packet", () => {
    const chromeZipPath = path.join(testRoot, "chrome.zip");
    const firefoxZipPath = path.join(testRoot, "firefox.zip");
    const outputDir = path.join(testRoot, "smoke-packet");

    runNodeScript("scripts/build-package.js", [
      "--target",
      "chrome",
      "--stage-dir",
      stageDir,
      "--zip",
      chromeZipPath,
    ]);
    runNodeScript("scripts/build-package.js", [
      "--target",
      "firefox",
      "--stage-dir",
      firefoxStageDir,
      "--zip",
      firefoxZipPath,
    ]);

    const result = createSmokePacket({
      repoRoot,
      outputDir,
      chromeStageDir: stageDir,
      chromeZipPath,
      firefoxStageDir,
      firefoxZipPath,
      sourceCommit: "test-commit",
      sourceDirty: false,
    });
    const packet = JSON.parse(fs.readFileSync(result.packetPath, "utf8"));
    const chromeResults = fs.readFileSync(result.chromeResultsPath, "utf8");
    const firefoxResults = fs.readFileSync(result.firefoxResultsPath, "utf8");

    expect(packet.releaseAuthorized).toBe(false);
    expect(packet.published).toBe(false);
    expect(packet.source).toEqual({ commit: "test-commit", dirty: false });
    expect(packet.chrome.stageDir).not.toMatch(/^\//);
    expect(packet.firefox.stageDir).not.toMatch(/^\//);
    expect(packet.chrome.zipSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(packet.firefox.zipSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(packet.chrome.manifest.background.service_worker).toBe(
      "src/core/background.js"
    );
    expect(packet.firefox.manifest.background.scripts).toContain(
      "src/core/background.js"
    );
    expect(packet.firefox.manifest.strictMinVersion).toBe("130.0");
    expect(packet.firefox.manifest.dataCollectionPermissionsPresent).toBe(true);
    expect(packet.firefox.manifest.dataCollectionPermissions).toEqual({
      required: ["none"],
    });
    expect(packet.firefox.minimumVersionChangeAuthorized).toBe(false);
    expect(chromeResults).toMatch(/Tester:/);
    expect(chromeResults).toContain(
      `# Chrome/Chromium v${packet.version} Staged-Package Smoke Result`
    );
    expect(chromeResults).not.toMatch(/\[x\]/i);
    expect(firefoxResults).toMatch(/Host permission recovery/);
    expect(firefoxResults).toContain(
      `# Firefox v${packet.version} Staged-Package Smoke Result`
    );
    expect(firefoxResults).not.toMatch(/\[x\]/i);
  });

  it("refuses packet output outside the repository or over existing evidence", () => {
    const outsideOutput = path.resolve(repoRoot, "../outside-smoke-packet");
    expect(() =>
      createSmokePacket({
        repoRoot,
        outputDir: outsideOutput,
        chromeStageDir: "missing",
        chromeZipPath: "missing",
        firefoxStageDir: "missing",
        firefoxZipPath: "missing",
        sourceCommit: "test-commit",
        sourceDirty: false,
      })
    ).toThrow(/must stay inside the repository/);

    const chromeZipPath = path.join(testRoot, "chrome.zip");
    const firefoxZipPath = path.join(testRoot, "firefox.zip");
    const outputDir = path.join(testRoot, "smoke-packet");
    runNodeScript("scripts/build-package.js", [
      "--target",
      "chrome",
      "--stage-dir",
      stageDir,
      "--zip",
      chromeZipPath,
    ]);
    runNodeScript("scripts/build-package.js", [
      "--target",
      "firefox",
      "--stage-dir",
      firefoxStageDir,
      "--zip",
      firefoxZipPath,
    ]);
    const options = {
      repoRoot,
      outputDir,
      chromeStageDir: stageDir,
      chromeZipPath,
      firefoxStageDir,
      firefoxZipPath,
      sourceCommit: "test-commit",
      sourceDirty: false,
    };

    createSmokePacket(options);
    expect(() => createSmokePacket(options)).toThrow(
      /Smoke packet output already exists/
    );
  });

  it("rejects mismatched Chrome and Firefox package versions", () => {
    const chromeZipPath = path.join(testRoot, "chrome.zip");
    const firefoxZipPath = path.join(testRoot, "firefox.zip");
    runNodeScript("scripts/build-package.js", [
      "--target",
      "chrome",
      "--stage-dir",
      stageDir,
      "--zip",
      chromeZipPath,
    ]);
    runNodeScript("scripts/build-package.js", [
      "--target",
      "firefox",
      "--stage-dir",
      firefoxStageDir,
      "--zip",
      firefoxZipPath,
    ]);
    const firefoxManifestPath = path.join(firefoxStageDir, "manifest.json");
    const firefoxManifest = JSON.parse(
      fs.readFileSync(firefoxManifestPath, "utf8")
    );
    firefoxManifest.version = "19.1.1";
    fs.writeFileSync(
      firefoxManifestPath,
      `${JSON.stringify(firefoxManifest, null, 2)}\n`
    );

    expect(() =>
      createSmokePacket({
        repoRoot,
        outputDir: path.join(testRoot, "mismatched-packet"),
        chromeStageDir: stageDir,
        chromeZipPath,
        firefoxStageDir,
        firefoxZipPath,
        sourceCommit: "test-commit",
        sourceDirty: false,
      })
    ).toThrow(/Chrome and Firefox package versions must match/);
  });
});
