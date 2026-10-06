import { describe, expect, it } from "vitest";

import { robotsProblems } from "../../scripts/smokeLive.mjs";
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

describe("the generated robots.txt (058 FR-020)", () => {
  const txt = buildRobotsTxt("https://learncoreskills.com/sitemap.xml");

  it("blocks no content and not the ad crawler, and references the sitemap", () => {
    expect(robotsProblems(txt)).toEqual([]);
    expect(txt).not.toMatch(/Disallow:/i);
    expect(txt).not.toMatch(/Mediapartners-Google/i);
    expect(txt).toContain("Sitemap: https://learncoreskills.com/sitemap.xml");
  });

  it("the live-site checker (C5) flags a policy that would block content or the ad crawler", () => {
    expect(robotsProblems("User-agent: *\nDisallow: /\n").length).toBeGreaterThan(0);
    expect(robotsProblems("User-agent: Mediapartners-Google\nDisallow: /\n").length).toBeGreaterThan(0);
  });
});
