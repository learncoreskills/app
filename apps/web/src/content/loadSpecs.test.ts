import { describe, expect, it } from "vitest";

import { documentationEntries } from "./index.js";

describe("loadSpecs (via documentationEntries)", () => {
  const specs = documentationEntries.filter((e) => e.category === "spec");

  it("finds every domain and feature spec under the sibling specs repo", () => {
    expect(specs.length).toBeGreaterThanOrEqual(10);
    const ids = specs.map((s) => s.id);
    expect(ids).toContain("mastery-and-scoring");
    expect(ids).toContain("058-adsense-compliance");
  });

  // "planned" (no tasks.md) is covered by deriveSpecStatus.test.ts; domain specs are always shipped
  // and feature folders take their status from tasks.md.
  it("contains at least one shipped and at least one in-progress spec", () => {
    const statuses = specs.map((s) => s.status);
    expect(statuses).toContain("shipped");
    expect(statuses).toContain("in-progress");
  });

  it("marks a domain spec shipped and extracts a real title, not a raw id", () => {
    const mastery = specs.find((s) => s.id === "mastery-and-scoring");
    expect(mastery?.title).toBe("Mastery and Scoring");
    expect(mastery?.status).toBe("shipped");
  });

  it("derives a feature spec's status from its tasks.md", () => {
    const adsense = specs.find((s) => s.id === "058-adsense-compliance");
    expect(adsense?.title).toBe("Feature Specification: AdSense Compliance");
    expect(adsense?.status).not.toBe("shipped");
  });
});
