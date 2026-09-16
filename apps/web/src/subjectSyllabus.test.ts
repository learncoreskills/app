import { describe, expect, it } from "vitest";

import { mathematicsSubject } from "./curriculum.js";
import { skillsFrameworkDomains } from "./skillsFramework.js";
import { skillsFrameworkSkillsByDomain, type SkillsFrameworkTier } from "./skillsFrameworkSkills.js";
import { buildReferenceSyllabusGrade, resolveSubjectPage, subjectLabelFor } from "./subjectSyllabus.js";

const TIERS: SkillsFrameworkTier[] = ["P", "G1", "G2", "G3", "G4", "G5"];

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
    const source = skillsFrameworkSkillsByDomain["science"]?.P ?? [];
    const rows = buildReferenceSyllabusGrade("science", "P");
    rows.forEach((row, index) => {
      expect(row.label).toBe(source[index]);
    });
  });

  it("returns Reference status with no icon and no activities under today's exercises data", () => {
    const rows = buildReferenceSyllabusGrade("science", "P");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.statusLabel).toBe("Reference");
      expect(row.statusIcon).toBeNull();
      expect(row.activities).toEqual([]);
      expect(row.allowRandom).toBe(false);
    }
  });

  it("returns an empty array for a domain/tier with no items", () => {
    expect(buildReferenceSyllabusGrade("digital-literacy", "P")).toEqual([]);
  });

  it("assigns positional ids of the form domainKey.tier.index", () => {
    const rows = buildReferenceSyllabusGrade("science", "P");
    rows.forEach((row, index) => {
      expect(row.id).toBe(`science.P.${index}`);
    });
  });
});
