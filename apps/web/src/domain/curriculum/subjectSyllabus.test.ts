import { describe, expect, it } from "vitest";

import { mathematicsSubject } from "./curriculum.js";
import { skillsFrameworkDomains } from "./skillsFramework.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import {
  buildReferenceSyllabusGrade,
  resolveSubjectPage,
  slugify,
  subjectLabelFor,
  uniqueSlugFor,
} from "./subjectSyllabus.js";

const TIERS: SkillsFrameworkTier[] = ["K", "G1", "G2", "G3", "G4", "G5", "G6"];

describe("resolveSubjectPage", () => {
  it("resolves a real, tracked subject", () => {
    expect(resolveSubjectPage("mathematics")).toEqual({ kind: "tracked", subject: mathematicsSubject });
  });

  it("resolves a reference-only domain", () => {
    const result = resolveSubjectPage("science");
    expect(result.kind).toBe("reference");
    if (result.kind === "reference") {
      expect(result.domain.domainKey).toBe("science");
    }
  });

  it("resolves an unknown id as not-found", () => {
    expect(resolveSubjectPage("not-a-real-id")).toEqual({ kind: "not-found" });
  });
});

describe("subjectLabelFor", () => {
  it("resolves the real Mathematics label", () => {
    expect(subjectLabelFor("mathematics")).toBe("Mathematics");
  });

  it("falls back to skillsFrameworkDomains for a non-Mathematics id", () => {
    expect(subjectLabelFor("money-financial-literacy")).toBe("Money");
  });

  it("falls back to the raw id for an unknown id", () => {
    expect(subjectLabelFor("not-a-real-id")).toBe("not-a-real-id");
  });
});

describe("buildReferenceSyllabusGrade", () => {
  for (const domain of skillsFrameworkDomains) {
    for (const tier of TIERS) {
      it(`matches skillsFrameworkSkillsByDomain's item count for ${domain.domainKey}/${tier} (SC-002/FR-004)`, () => {
        const expectedCount = skillsFrameworkSkillsByDomain[domain.domainKey]?.[tier]?.length ?? 0;
        expect(buildReferenceSyllabusGrade(domain.domainKey, tier)).toHaveLength(expectedCount);
      });
    }
  }

  it("copies label text verbatim from the source array (FR-003)", () => {
    const source = skillsFrameworkSkillsByDomain["science"]?.K ?? [];
    const rows = buildReferenceSyllabusGrade("science", "K");
    rows.forEach((row, index) => {
      expect(row.label).toBe(source[index]);
    });
  });

  it("returns Reference status with no icon and no activities under today's exercises data", () => {
    const rows = buildReferenceSyllabusGrade("science", "K");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.statusLabel).toBe("Reference");
      expect(row.statusIcon).toBeNull();
      expect(row.activities).toEqual([]);
      expect(row.allowRandom).toBe(false);
    }
  });

  it("returns an empty array for a domain/tier with no items", () => {
    expect(buildReferenceSyllabusGrade("digital-literacy", "K")).toEqual([]);
  });

  // someimprovements.md (#8): row ids are now human-readable slugs (this row's own URL segment,
  // seo/routes.ts), not a numeric domainKey.tier.index — never persisted anywhere, so safe to
  // change (see subjectSyllabus.ts's uniqueSlugFor/slugify doc comments).
  it("assigns a human-readable slug of each row's own label as its id", () => {
    const source = skillsFrameworkSkillsByDomain["science"]?.K ?? [];
    const rows = buildReferenceSyllabusGrade("science", "K");
    const takenSlugs = new Set<string>();
    rows.forEach((row, index) => {
      expect(row.id).toBe(uniqueSlugFor(source[index] as string, takenSlugs));
    });
  });

  it("disambiguates two rows sharing the same slugified label within one grade", () => {
    const rows = buildReferenceSyllabusGrade("science", "K");
    const ids = rows.map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("slugify", () => {
  it("lowercases, strips accents, and hyphenates non-alphanumeric runs", () => {
    expect(slugify("Compte jusqu'à 1 000")).toBe("compte-jusqu-a-1-000");
  });

  it("trims leading/trailing hyphens", () => {
    expect(slugify("  Hello, World!  ")).toBe("hello-world");
  });
});

describe("uniqueSlugFor", () => {
  it("returns the plain slug the first time a label is seen", () => {
    const taken = new Set<string>();
    expect(uniqueSlugFor("Count to 1000", taken)).toBe("count-to-1000");
  });

  it("appends a numeric suffix on a repeat", () => {
    const taken = new Set<string>();
    uniqueSlugFor("Count to 1000", taken);
    expect(uniqueSlugFor("Count to 1000", taken)).toBe("count-to-1000-2");
    expect(uniqueSlugFor("Count to 1000", taken)).toBe("count-to-1000-3");
  });
});
