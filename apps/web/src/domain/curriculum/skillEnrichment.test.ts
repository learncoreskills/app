import { describe, expect, it } from "vitest";
import { enrichmentMarkdown as packageMarkdown, skillById } from "@learncoreskills/subject-math";

import { enrichmentMarkdown, skillIdFromSlug } from "./skillEnrichment.js";
import { syllabusSkillById } from "./syllabusSkills.js";

describe("skillIdFromSlug", () => {
  it.each([
    ["k-ns-4-touch-each-object-once", "K-NS-4"],
    ["g3-op-12", "G3-OP-12"],
    ["g1-fr-3-halves-and-quarters", "G1-FR-3"],
  ])("%s -> %s", (slug, id) => {
    expect(skillIdFromSlug(slug)).toBe(id);
  });

  it("returns undefined for a slug without a skill id", () => {
    expect(skillIdFromSlug("count-to-20")).toBeUndefined();
    expect(skillIdFromSlug("")).toBeUndefined();
  });
});

describe("enrichmentMarkdown", () => {
  it("matches the mathematics package's own markdown, so counts there and here agree", () => {
    for (const lang of ["en", "fr"] as const) {
      const enrichment = skillById("K-NS-1")!.enrichment![lang]!;
      expect(enrichmentMarkdown(enrichment, lang)).toBe(packageMarkdown(enrichment, lang));
    }
  });

  it("reaches the app's skill view for an enriched skill and not for a plain one", () => {
    expect(syllabusSkillById("K-NS-10")?.enrichment?.fr?.meaning).toContain("Compter à partir");
    expect(syllabusSkillById("K-NS-9")?.enrichment).toBeUndefined();
  });
});
