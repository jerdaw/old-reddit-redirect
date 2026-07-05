import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readLoggerScript() {
  return fs.readFileSync(
    path.join(__dirname, "..", "src/core/logger.js"),
    "utf8"
  );
}

describe("Logger classic script", () => {
  it("attaches to globalThis in a windowless service worker context", () => {
    const script = readLoggerScript();
    delete globalThis.Logger;

    expect(() => {
      new Function("module", "window", script)(undefined, undefined);
    }).not.toThrow();

    expect(globalThis.Logger).toEqual(
      expect.objectContaining({
        debug: expect.any(Function),
        error: expect.any(Function),
        handleChromeError: expect.any(Function),
        info: expect.any(Function),
        setLevel: expect.any(Function),
        warn: expect.any(Function),
      })
    );
  });
});
