import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";

const repoRoot = process.cwd();
const testRoot = path.join(repoRoot, "build", "test-package-scripts");
const stageDir = path.join(testRoot, "stage");
const zipPath = path.join(testRoot, "old-reddit-enhanced-test.zip");

function runNodeScript(scriptPath, args = []) {
  execFileSync("node", [scriptPath, ...args], {
    cwd: repoRoot,
    stdio: "pipe",
  });
}

function listZipEntries(filePath) {
  return execFileSync("unzip", ["-Z", "-1", filePath], {
    cwd: repoRoot,
    encoding: "utf8",
  })
    .split("\n")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

describe.sequential("package scripts", () => {
  beforeEach(() => {
    fs.rmSync(testRoot, { recursive: true, force: true });
  });

  afterEach(() => {
    fs.rmSync(testRoot, { recursive: true, force: true });
  });

  it("stages the extension payload with required files", () => {
    runNodeScript("scripts/build-package.js", ["--stage-dir", stageDir]);

    expect(fs.existsSync(path.join(stageDir, "manifest.json"))).toBe(true);
    expect(
      fs.existsSync(path.join(stageDir, "_locales", "en", "messages.json"))
    ).toBe(true);
    expect(fs.existsSync(path.join(stageDir, "img", "icon128.png"))).toBe(true);
    expect(fs.existsSync(path.join(stageDir, "docs"))).toBe(false);
    expect(fs.existsSync(path.join(stageDir, "scripts"))).toBe(false);
  });

  it("builds a zip and verifies the packaged contents", () => {
    runNodeScript("scripts/build-package.js", [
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
