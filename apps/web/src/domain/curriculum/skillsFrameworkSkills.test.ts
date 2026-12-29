import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { skillsFrameworkDomains } from "./skillsFramework.js";
import { skillsFrameworkSkillsByDomain } from "./skillsFrameworkSkills.js";
import { skillsFrameworkSkillsByDomainFr } from "./skillsFrameworkSkills.fr.js";
import { resetSubjectLoaderForTests, seedSubjectForTests } from "../session/subjectLoader.js";
import type { SubjectModule } from "@learncoreskills/subject-contract";

/** 030-math-skills-reference-migration: mathematics no longer hardcodes its reference text here
 *  — it's read live from the loaded math subject module, so it's empty (`{}`) until seeded,
 *  unlike every other (still-hardcoded) domain. */
const MATHEMATICS_DOMAIN_KEY = "mathematics";

const fakeSkillsReference = {
  en: { P: ["fake en P skill"], G1: ["fake en G1 skill"] },
  fr: { P: ["fake fr P skill"], G1: ["fake fr G1 skill"] },
};

function seedFakeMathModule(): void {
  const mod: SubjectModule & { skillsReference: typeof fakeSkillsReference } = {
    subjectId: "math",
    competencies: [],
    plugins: [],
    exercises: [],
    skillsReference: fakeSkillsReference,
    register: () => {},
  };
  seedSubjectForTests("math", mod);
}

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

  it("has at least one tier for every non-mathematics domain", () => {
    for (const domain of skillsFrameworkDomains) {
      if (domain.domainKey === MATHEMATICS_DOMAIN_KEY) continue;
      const tiers = skillsFrameworkSkillsByDomain[domain.domainKey] ?? {};
      expect(Object.keys(tiers).length, `${domain.domainKey} has no tiers`).toBeGreaterThan(0);
    }
  });
});

describe("mathematics skillsReference live sync (030-math-skills-reference-migration)", () => {
  beforeEach(() => {
    resetSubjectLoaderForTests();
  });

  afterEach(() => {
    resetSubjectLoaderForTests();
  });

  it("is absent/empty before the math subject loads", () => {
    expect(skillsFrameworkSkillsByDomain[MATHEMATICS_DOMAIN_KEY]).toEqual({});
    expect(skillsFrameworkSkillsByDomainFr[MATHEMATICS_DOMAIN_KEY]).toEqual({});
  });

  it("is populated once seedSubjectForTests seeds a ready math module", () => {
    seedFakeMathModule();
    expect(skillsFrameworkSkillsByDomain[MATHEMATICS_DOMAIN_KEY]).toEqual(fakeSkillsReference.en);
    expect(skillsFrameworkSkillsByDomainFr[MATHEMATICS_DOMAIN_KEY]).toEqual(fakeSkillsReference.fr);
  });

  it("is cleared again after resetSubjectLoaderForTests", () => {
    seedFakeMathModule();
    resetSubjectLoaderForTests();
    expect(skillsFrameworkSkillsByDomain[MATHEMATICS_DOMAIN_KEY]).toEqual({});
    expect(skillsFrameworkSkillsByDomainFr[MATHEMATICS_DOMAIN_KEY]).toEqual({});
  });

  it("does not affect non-mathematics domains when the math subject is unavailable", () => {
    const scienceBefore = { ...skillsFrameworkSkillsByDomain["science"] };
    seedFakeMathModule();
    resetSubjectLoaderForTests();
    expect(skillsFrameworkSkillsByDomain["science"]).toEqual(scienceBefore);
  });
});
