#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { createHash } from "crypto";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";
import { dirname, relative, resolve, sep } from "path";

function getArg(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1 || index === process.argv.length - 1) {
    return null;
  }
  return process.argv[index + 1];
}

function sha256(filePath) {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function repoRelative(repoRoot, filePath) {
  const value = relative(repoRoot, filePath).split(sep).join("/");
  if (!value || value === ".." || value.startsWith("../")) {
    throw new Error(
      `Smoke packet path must stay inside the repository: ${filePath}`
    );
  }
  return value;
}

function assertNewOutputDirectory(repoRoot, outputDir) {
  const resolvedOutputDir = resolve(outputDir);
  repoRelative(resolve(repoRoot), resolvedOutputDir);
  if (existsSync(resolvedOutputDir)) {
    throw new Error(
      `Smoke packet output already exists; preserve it or choose a new directory: ${resolvedOutputDir}`
    );
  }
  return resolvedOutputDir;
}

function readManifest(stageDir) {
  const manifestPath = resolve(stageDir, "manifest.json");
  if (!existsSync(manifestPath)) {
    throw new Error(`Staged manifest was not found: ${manifestPath}`);
  }
  return {
    path: manifestPath,
    data: JSON.parse(readFileSync(manifestPath, "utf8")),
  };
}

function summarizeManifest(manifest) {
  return {
    version: manifest.version,
    manifestVersion: manifest.manifest_version,
    background: manifest.background,
    permissions: manifest.permissions || [],
    hostPermissions: manifest.host_permissions || [],
  };
}

function resultSheet(browser, version) {
  const firefoxOnly =
    browser === "Firefox"
      ? [
          "- [ ] Reddit host access is granted.",
          "- [ ] Missing host access is surfaced in the popup.",
          "- [ ] Host permission recovery restores redirects.",
        ]
      : [];

  return `# ${browser} v${version} Staged-Package Smoke Result

Tester:
Date (YYYY-MM-DD):
Commit:
Browser version:
Packet JSON: \`packet.json\`

Use the canonical steps in \`docs/testing/MANUAL-TEST-v19.1.0.md\`.
Leave every item blank until it is observed in this browser.

- [ ] Staged package loaded without an extension error.
- [ ] Redirect baseline and allowlisted paths passed.
- [ ] Popup, global toggle, and OFF badge passed.
- [ ] Custom pause and remembered minutes passed.
- [ ] Auto, Light, and Dark display modes passed.
- [ ] Old tabs / New tabs switching passed.
- [ ] Subreddit exceptions and NSFW override passed.
- [ ] Basic subreddit/title filtering and nag blocking passed.
- [ ] Options page retained controls loaded and persisted.
${firefoxOnly.join("\n")}
- [ ] No removed feature surface appeared.
- [ ] No unexpected console or extension error was observed.

Overall: pass / fail / blocked
Blocker or notes:

This sheet is local evidence only. It does not authorize release, tagging,
publishing, store upload, or a Firefox support-policy change.
`;
}

function packetReadme(version) {
  return `# v${version} Local Browser Smoke Packet

This ignored packet was generated from locally built and verified packages.
It does not authorize a release or publish anything.

1. Review \`packet.json\` and require \`source.dirty\` to be \`false\` for final
   release evidence.
2. Load \`build/package/\` as an unpacked Chrome/Chromium extension.
3. Complete \`chrome-results.md\` using the canonical manual guide.
4. Load \`build/package-firefox/manifest.json\` as a temporary Firefox add-on.
5. Complete \`firefox-results.md\`, including host-permission recovery.
6. Keep the two browser results separate and do not infer one from the other.

The generated hashes identify the exact local zips. Do not tag, upload, or
publish them without separate authorization.
`;
}

export function createSmokePacket({
  repoRoot,
  outputDir,
  chromeStageDir,
  chromeZipPath,
  firefoxStageDir,
  firefoxZipPath,
  sourceCommit,
  sourceDirty,
}) {
  const resolvedRepoRoot = resolve(repoRoot);
  const resolvedOutputDir = assertNewOutputDirectory(
    resolvedRepoRoot,
    outputDir
  );
  const chromeManifest = readManifest(chromeStageDir);
  const firefoxManifest = readManifest(firefoxStageDir);

  if (
    !chromeManifest.data.version ||
    chromeManifest.data.version !== firefoxManifest.data.version
  ) {
    throw new Error(
      `Chrome and Firefox package versions must match: ${chromeManifest.data.version || "missing"} != ${firefoxManifest.data.version || "missing"}`
    );
  }
  const version = chromeManifest.data.version;

  for (const zipPath of [chromeZipPath, firefoxZipPath]) {
    if (!existsSync(zipPath)) {
      throw new Error(`Verified package zip was not found: ${zipPath}`);
    }
  }

  const gecko = firefoxManifest.data.browser_specific_settings?.gecko || {};
  const packet = {
    generatedAt: new Date().toISOString(),
    version,
    releaseAuthorized: false,
    published: false,
    source: {
      commit: sourceCommit,
      dirty: sourceDirty,
    },
    chrome: {
      stageDir: repoRelative(resolvedRepoRoot, chromeStageDir),
      zipPath: repoRelative(resolvedRepoRoot, chromeZipPath),
      zipSha256: sha256(chromeZipPath),
      manifestSha256: sha256(chromeManifest.path),
      manifest: summarizeManifest(chromeManifest.data),
    },
    firefox: {
      stageDir: repoRelative(resolvedRepoRoot, firefoxStageDir),
      zipPath: repoRelative(resolvedRepoRoot, firefoxZipPath),
      zipSha256: sha256(firefoxZipPath),
      manifestSha256: sha256(firefoxManifest.path),
      manifest: {
        ...summarizeManifest(firefoxManifest.data),
        strictMinVersion: gecko.strict_min_version || null,
        dataCollectionPermissionsPresent: Object.hasOwn(
          gecko,
          "data_collection_permissions"
        ),
        dataCollectionPermissions: gecko.data_collection_permissions || null,
      },
      minimumVersionChangeAuthorized: false,
      dataCollectionMetadataChangeAuthorized: false,
    },
    manualEvidence: {
      chrome: "pending",
      firefox: "pending",
    },
  };

  mkdirSync(dirname(resolvedOutputDir), { recursive: true });
  try {
    mkdirSync(resolvedOutputDir);
  } catch (error) {
    if (error?.code === "EEXIST") {
      throw new Error(
        `Smoke packet output already exists; preserve it or choose a new directory: ${resolvedOutputDir}`
      );
    }
    throw error;
  }
  const packetPath = resolve(resolvedOutputDir, "packet.json");
  const readmePath = resolve(resolvedOutputDir, "README.md");
  const chromeResultsPath = resolve(resolvedOutputDir, "chrome-results.md");
  const firefoxResultsPath = resolve(resolvedOutputDir, "firefox-results.md");
  writeFileSync(packetPath, `${JSON.stringify(packet, null, 2)}\n`);
  writeFileSync(readmePath, packetReadme(version));
  writeFileSync(chromeResultsPath, resultSheet("Chrome/Chromium", version));
  writeFileSync(firefoxResultsPath, resultSheet("Firefox", version));

  return {
    packetPath,
    readmePath,
    chromeResultsPath,
    firefoxResultsPath,
  };
}

function runNodeScript(repoRoot, script, args) {
  const result = spawnSync(
    process.execPath,
    [resolve(repoRoot, script), ...args],
    {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: "inherit",
    }
  );
  if (result.status !== 0) {
    throw new Error(`${script} failed with exit code ${result.status}`);
  }
}

function gitOutput(repoRoot, args) {
  const result = spawnSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr.trim()}`);
  }
  return result.stdout.trim();
}

function main() {
  const repoRoot = process.cwd();
  const version = JSON.parse(
    readFileSync(resolve(repoRoot, "package.json"), "utf8")
  ).version;
  const chromeStageDir = resolve(repoRoot, "build/package");
  const firefoxStageDir = resolve(repoRoot, "build/package-firefox");
  const chromeZipPath = resolve(repoRoot, "old-reddit-enhanced.zip");
  const firefoxZipPath = resolve(repoRoot, "old-reddit-enhanced-firefox.zip");
  const outputDir = resolve(
    repoRoot,
    getArg("--output-dir") || `artifacts/manual-smoke/v${version}`
  );
  assertNewOutputDirectory(repoRoot, outputDir);

  runNodeScript(repoRoot, "scripts/build-package.js", [
    "--target",
    "chrome",
    "--stage-dir",
    chromeStageDir,
    "--zip",
    chromeZipPath,
  ]);
  runNodeScript(repoRoot, "scripts/check-package.js", [
    "--stage-dir",
    chromeStageDir,
    "--zip",
    chromeZipPath,
  ]);
  runNodeScript(repoRoot, "scripts/build-package.js", [
    "--target",
    "firefox",
    "--stage-dir",
    firefoxStageDir,
    "--zip",
    firefoxZipPath,
  ]);
  runNodeScript(repoRoot, "scripts/check-package.js", [
    "--stage-dir",
    firefoxStageDir,
    "--zip",
    firefoxZipPath,
  ]);

  const sourceCommit = gitOutput(repoRoot, ["rev-parse", "--short=12", "HEAD"]);
  const sourceDirty = gitOutput(repoRoot, ["status", "--porcelain"]).length > 0;
  const result = createSmokePacket({
    repoRoot,
    outputDir,
    chromeStageDir,
    chromeZipPath,
    firefoxStageDir,
    firefoxZipPath,
    sourceCommit,
    sourceDirty,
  });

  console.log(`Prepared local smoke packet at ${outputDir}`);
  console.log(`Packet JSON: ${result.packetPath}`);
  console.log("No browser was opened and no release action was performed.");
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`Smoke packet preparation failed: ${error.message}`);
    process.exit(1);
  }
}
