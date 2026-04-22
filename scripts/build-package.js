#!/usr/bin/env node

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "fs";
import { dirname, join, resolve } from "path";
import { execFileSync } from "child_process";

function getArg(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1 || index === process.argv.length - 1) {
    return null;
  }

  return process.argv[index + 1];
}

const rootDir = process.cwd();
const stageDir = resolve(rootDir, getArg("--stage-dir") || "build/package");
const zipPathArg = getArg("--zip");
const zipPath = zipPathArg ? resolve(rootDir, zipPathArg) : null;
const target = getArg("--target") || "chrome";

if (!["chrome", "firefox"].includes(target)) {
  throw new Error(`Unsupported target "${target}". Use chrome or firefox.`);
}

const FILES_TO_COPY = ["rules.json", "LICENSE.txt"];
const DIRECTORIES_TO_COPY = ["src", "modules", "_locales"];
const REQUIRED_STAGE_FILES = [
  "manifest.json",
  "rules.json",
  "LICENSE.txt",
  "_locales/en/messages.json",
  "src/pages/popup/popup.html",
  "modules/loader.js",
  "img/icon128.png",
];
const FIREFOX_BACKGROUND_SCRIPTS = [
  "src/core/logger.js",
  "src/core/reddit-permissions.js",
  "src/core/storage-schema.js",
  "src/core/storage-operations.js",
  "src/core/storage-migration.js",
  "src/core/storage.js",
  "src/core/nsfw-redirect.js",
  "src/core/background.js",
];
const FORBIDDEN_STAGE_ENTRIES = [
  ".github",
  "docs",
  "tests",
  "scripts",
  "package.json",
  "package-lock.json",
  "README.md",
  "CHANGELOG.md",
];

function copyEntry(relativePath) {
  const sourcePath = resolve(rootDir, relativePath);
  const targetPath = resolve(stageDir, relativePath);

  if (!existsSync(sourcePath)) {
    throw new Error(`Missing required source entry: ${relativePath}`);
  }

  mkdirSync(dirname(targetPath), { recursive: true });
  cpSync(sourcePath, targetPath, { recursive: true });
}

function buildManifest() {
  const manifest = JSON.parse(
    readFileSync(resolve(rootDir, "manifest.json"), "utf8")
  );

  if (target === "firefox") {
    manifest.background = {
      scripts: FIREFOX_BACKGROUND_SCRIPTS,
    };
    manifest.permissions = (manifest.permissions || []).filter(
      (permission) => permission !== "offscreen"
    );

    if (manifest.browser_specific_settings?.gecko_android) {
      delete manifest.browser_specific_settings.gecko_android;
    }
  }

  return manifest;
}

function writeManifest() {
  const targetPath = resolve(stageDir, "manifest.json");
  mkdirSync(dirname(targetPath), { recursive: true });
  writeFileSync(targetPath, `${JSON.stringify(buildManifest(), null, 2)}\n`);
}

function copyIcons() {
  const sourceDir = resolve(rootDir, "img");
  const targetDir = resolve(stageDir, "img");
  const iconNames = readdirSync(sourceDir).filter(
    (name) => name.startsWith("icon") && name.endsWith(".png")
  );

  mkdirSync(targetDir, { recursive: true });

  for (const iconName of iconNames) {
    cpSync(join(sourceDir, iconName), join(targetDir, iconName));
  }
}

function assertStageContents() {
  for (const relativePath of REQUIRED_STAGE_FILES) {
    if (!existsSync(resolve(stageDir, relativePath))) {
      throw new Error(
        `Staged package is missing required file: ${relativePath}`
      );
    }
  }

  for (const relativePath of FORBIDDEN_STAGE_ENTRIES) {
    if (existsSync(resolve(stageDir, relativePath))) {
      throw new Error(
        `Staged package unexpectedly contains repo-only entry: ${relativePath}`
      );
    }
  }
}

function stagePackage() {
  rmSync(stageDir, { recursive: true, force: true });
  mkdirSync(stageDir, { recursive: true });

  writeManifest();

  for (const filePath of FILES_TO_COPY) {
    copyEntry(filePath);
  }

  for (const dirPath of DIRECTORIES_TO_COPY) {
    copyEntry(dirPath);
  }

  copyIcons();
  assertStageContents();
}

function createZip() {
  if (!zipPath) {
    return;
  }

  rmSync(zipPath, { force: true });

  execFileSync("zip", ["-r", zipPath, ".", "-x", "*.DS_Store"], {
    cwd: stageDir,
    stdio: "inherit",
  });
}

try {
  stagePackage();

  if (!statSync(stageDir).isDirectory()) {
    throw new Error(`Stage directory was not created: ${stageDir}`);
  }

  createZip();

  console.log(`Staged ${target} extension at ${stageDir}`);
  if (zipPath) {
    console.log(`Created package ${zipPath}`);
  }
} catch (error) {
  console.error(`Failed to build package: ${error.message}`);
  process.exit(1);
}
