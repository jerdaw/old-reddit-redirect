import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

function readFile(relativePath) {
  return fs.readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("popup path wiring", () => {
  it("should keep the manifest popup path and background popup override aligned", () => {
    const manifest = JSON.parse(readFile("manifest.json"));
    const backgroundJs = readFile("src/core/background.js");

    expect(manifest.action.default_popup).toBe("src/pages/popup/popup.html");
    expect(backgroundJs).toContain(
      'const POPUP_PATH = "src/pages/popup/popup.html";'
    );
    expect(backgroundJs).toContain(
      "chrome.action.setPopup({ popup: POPUP_PATH }"
    );
  });
});
