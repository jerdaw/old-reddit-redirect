#!/usr/bin/env node

import { existsSync } from "fs";
import { resolve } from "path";
import { listZipEntries } from "./zip-utils.js";

function getArg(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1 || index === process.argv.length - 1) {
    return null;
  }

  return process.argv[index + 1];
}

const rootDir = process.cwd();
const stageDir = resolve(rootDir, getArg("--stage-dir") || "build/package");
const zipPath = resolve(rootDir, getArg("--zip") || "old-reddit-enhanced.zip");

const REQUIRED_FILES = [
  "manifest.json",
  "rules.json",
  "LICENSE.txt",
  "_locales/en/messages.json",
  "src/pages/popup/popup.html",
  "modules/loader.js",
  "img/icon128.png",
];
const FORBIDDEN_PREFIXES = [".github/", "docs/", "tests/", "scripts/"];
const FORBIDDEN_FILES = [
  "package.json",
  "package-lock.json",
  "README.md",
  "CHANGELOG.md",
];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

try {
  assert(existsSync(stageDir), `Missing stage directory: ${stageDir}`);
  assert(existsSync(zipPath), `Missing zip file: ${zipPath}`);

  for (const relativePath of REQUIRED_FILES) {
    assert(
      existsSync(resolve(stageDir, relativePath)),
      `Stage directory is missing ${relativePath}`
    );
  }

  const zipEntries = new Set(listZipEntries(zipPath));

  for (const relativePath of REQUIRED_FILES) {
    assert(zipEntries.has(relativePath), `Zip file is missing ${relativePath}`);
  }

  for (const prefix of FORBIDDEN_PREFIXES) {
    assert(
      !Array.from(zipEntries).some((entry) => entry.startsWith(prefix)),
      `Zip file unexpectedly contains entries under ${prefix}`
    );
  }

  for (const relativePath of FORBIDDEN_FILES) {
    assert(
      !zipEntries.has(relativePath),
      `Zip file unexpectedly contains ${relativePath}`
    );
  }

  console.log(`Verified staged package at ${stageDir}`);
  console.log(`Verified zip contents in ${zipPath}`);
} catch (error) {
  console.error(`Package verification failed: ${error.message}`);
  process.exit(1);
}
