import { describe, it, expect } from "vitest";
import { loadRules, loadManifest } from "./setup.js";

describe("rules.json validation", () => {
  const rules = loadRules();
  const ruleById = new Map(rules.map((rule) => [rule.id, rule]));

  it("should be a valid JSON array", () => {
    expect(Array.isArray(rules)).toBe(true);
    expect(rules.length).toBeGreaterThan(0);
  });

  it("should have unique rule IDs", () => {
    const ids = rules.map((r) => r.id);
    const uniqueIds = [...new Set(ids)];
    expect(ids.length).toBe(uniqueIds.length);
  });

  it("should have required fields for each rule", () => {
    const requiredFields = ["id", "priority", "action", "condition"];
    for (const rule of rules) {
      for (const field of requiredFields) {
        expect(rule).toHaveProperty(field);
      }
    }
  });

  it("should have valid action types", () => {
    const validActions = ["allow", "redirect", "modifyHeaders"];
    for (const rule of rules) {
      expect(validActions).toContain(rule.action.type);
    }
  });

  it("should have resourceTypes in each condition", () => {
    for (const rule of rules) {
      expect(rule.condition).toHaveProperty("resourceTypes");
      expect(Array.isArray(rule.condition.resourceTypes)).toBe(true);
    }
  });

  it("should have valid regex patterns", () => {
    for (const rule of rules) {
      if (rule.condition.regexFilter) {
        expect(() => new RegExp(rule.condition.regexFilter)).not.toThrow();
      }
    }
  });

  it("should have priority between 1 and 3", () => {
    for (const rule of rules) {
      expect(rule.priority).toBeGreaterThanOrEqual(1);
      expect(rule.priority).toBeLessThanOrEqual(3);
    }
  });

  it("keeps rule IDs in documented priority ranges", () => {
    for (const id of [1, 2, 3, 4, 5]) {
      expect(ruleById.get(id)).toMatchObject({
        priority: 3,
        action: { type: "allow" },
      });
    }

    expect(ruleById.get(10)).toMatchObject({
      priority: 2,
      action: { type: "modifyHeaders" },
    });

    for (const id of [11, 12]) {
      expect(ruleById.get(id)).toMatchObject({
        priority: 2,
        action: { type: "redirect" },
      });
    }

    for (const id of [20, 21, 22]) {
      expect(ruleById.get(id)).toMatchObject({
        priority: 1,
        action: { type: "redirect" },
      });
    }
  });

  it("keeps allowlist priorities higher than redirect priorities", () => {
    const allowPriorities = [1, 2, 3, 4, 5].map(
      (id) => ruleById.get(id).priority
    );
    const redirectPriorities = [20, 21, 22].map(
      (id) => ruleById.get(id).priority
    );

    expect(Math.min(...allowPriorities)).toBeGreaterThan(
      Math.max(...redirectPriorities)
    );
  });

  it("keeps special gallery and video redirects at priority 2", () => {
    expect(ruleById.get(11).condition.regexFilter).toContain("/gallery/");
    expect(ruleById.get(11).action.redirect.regexSubstitution).toBe(
      "https://old.reddit.com/comments/\\2"
    );
    expect(ruleById.get(11).priority).toBe(2);

    expect(ruleById.get(12).condition.regexFilter).toContain("/videos?/");
    expect(ruleById.get(12).action.redirect.regexSubstitution).toBe(
      "https://old.reddit.com/comments/\\2"
    );
    expect(ruleById.get(12).priority).toBe(2);
  });

  it("keeps chat, mod, and sh hosts as allow rules", () => {
    expect(ruleById.get(3)).toMatchObject({
      priority: 3,
      action: { type: "allow" },
      condition: { urlFilter: "||chat.reddit.com/*" },
    });
    expect(ruleById.get(4)).toMatchObject({
      priority: 3,
      action: { type: "allow" },
      condition: { urlFilter: "||mod.reddit.com/*" },
    });
    expect(ruleById.get(5)).toMatchObject({
      priority: 3,
      action: { type: "allow" },
      condition: { urlFilter: "||sh.reddit.com/*" },
    });
  });
});

describe("manifest.json validation", () => {
  const manifest = loadManifest();

  it("should have required manifest fields", () => {
    expect(manifest).toHaveProperty("name");
    expect(manifest).toHaveProperty("version");
    expect(manifest).toHaveProperty("manifest_version", 3);
  });

  it("should have declarativeNetRequest permission", () => {
    expect(manifest.permissions).toContain(
      "declarativeNetRequestWithHostAccess"
    );
  });

  it("should have host_permissions array", () => {
    expect(Array.isArray(manifest.host_permissions)).toBe(true);
    expect(manifest.host_permissions.length).toBeGreaterThan(0);
  });

  it("should have ruleset configuration", () => {
    expect(manifest.declarative_net_request).toBeDefined();
    expect(manifest.declarative_net_request.rule_resources).toBeDefined();
    expect(manifest.declarative_net_request.rule_resources[0].id).toBe(
      "ruleset_1"
    );
  });

  it("keeps host permissions for Reddit hosts referenced by rules", () => {
    expect(manifest.host_permissions).toEqual(
      expect.arrayContaining([
        "*://reddit.com/*",
        "*://www.reddit.com/*",
        "*://new.reddit.com/*",
        "*://np.reddit.com/*",
        "*://nr.reddit.com/*",
        "*://ns.reddit.com/*",
        "*://amp.reddit.com/*",
        "*://i.reddit.com/*",
        "*://m.reddit.com/*",
        "*://chat.reddit.com/*",
        "*://mod.reddit.com/*",
        "*://sh.reddit.com/*",
        "*://i.redd.it/*",
        "*://preview.redd.it/*",
        "*://*.reddit.com.onion/*",
      ])
    );
  });
});
