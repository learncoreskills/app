import { describe, expect, it } from "vitest";

import { skillsFrameworkDomains } from "./skillsFramework.js";
import { skillsFrameworkSkillsByDomain } from "./skillsFrameworkSkills.js";

describe("skillsFrameworkSkillsByDomain", () => {
  it("has exactly one entry per domain in skillsFrameworkDomains", () => {
    const domainKeys = new Set(skillsFrameworkDomains.map((domain) => domain.domainKey));
    const skillKeys = new Set(Object.keys(skillsFrameworkSkillsByDomain));
    expect(skillKeys).toEqual(domainKeys);
  });

  it("never stores a tier as a present-but-empty array", () => {
    for (const [domainKey, tiers] of Object.entries(skillsFrameworkSkillsByDomain)) {
      for (const [tier, skills] of Object.entries(tiers)) {
        expect(skills!.length, `${domainKey}.${tier} should be omitted, not empty`).toBeGreaterThan(0);
      }
    }
  });

  it("has at least one tier for every domain", () => {
    for (const domain of skillsFrameworkDomains) {
      const tiers = skillsFrameworkSkillsByDomain[domain.domainKey] ?? {};
      expect(Object.keys(tiers).length, `${domain.domainKey} has no tiers`).toBeGreaterThan(0);
    }
  });
});
