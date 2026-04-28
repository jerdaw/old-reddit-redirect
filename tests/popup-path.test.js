import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

function readFile(relativePath) {
  return fs.readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("popup path wiring", () => {
  it("keeps the manifest popup path pointed at the retained popup", () => {
    const manifest = JSON.parse(readFile("manifest.json"));
    const popupHtml = readFile("src/pages/popup/popup.html");

    expect(manifest.action.default_popup).toBe("src/pages/popup/popup.html");
    expect(popupHtml).toContain("Pause for");
    expect(popupHtml).toContain("pause-minutes");
  });
});
