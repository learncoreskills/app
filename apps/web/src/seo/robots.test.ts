import { describe, expect, it } from "vitest";

import { buildRobotsTxt } from "./robots.js";

describe("buildRobotsTxt", () => {
  it("emits User-agent/Allow and the Sitemap line by default", () => {
    const txt = buildRobotsTxt("https://learncoreskills.com/sitemap.xml");
    expect(txt).toContain("User-agent: *");
    expect(txt).toContain("Allow: /");
    expect(txt).toContain("Sitemap: https://learncoreskills.com/sitemap.xml");
  });

  it("emits Disallow lines instead of Allow when disallowedPaths is non-empty", () => {
    const txt = buildRobotsTxt("https://learncoreskills.com/sitemap.xml", ["/private", "/draft"]);
    expect(txt).toContain("Disallow: /private");
    expect(txt).toContain("Disallow: /draft");
    expect(txt).not.toContain("Allow: /");
  });
});
