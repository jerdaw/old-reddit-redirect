import { describe, it, expect, vi, beforeEach } from "vitest";
import { openIssueReporter } from "../modules/support/issue-reporter.js";

describe("Issue Reporter", () => {
  beforeEach(() => {
    window.open = vi.fn();
  });

  it("opens a bug report URL", () => {
    openIssueReporter("bug");

    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining("labels=bug"),
      "_blank"
    );
  });

  it("opens a broken selector URL with context", () => {
    openIssueReporter("selector", {
      url: "http://test.com",
      pageType: "Reddit",
    });

    const call = window.open.mock.calls[0][0];
    expect(call).toContain("labels=broken-selector");
    expect(call).toContain(encodeURIComponent("http://test.com"));
    expect(call).toContain("Reddit");
  });
});
