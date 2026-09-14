import { describe, expect, it } from "vitest";

import { documentationEntries } from "./index.js";

describe("loadNarrativeDocs (via documentationEntries)", () => {
  const narrative = documentationEntries.filter((e) => e.category !== "spec");

  it("finds the product vision and curriculum docs", () => {
    const ids = narrative.map((d) => d.id);
    expect(ids).toContain("product-vision");
    expect(ids).toContain("product-curriculum");
  });

  it("finds the top-level architecture doc and at least one ADR", () => {
    const ids = narrative.map((d) => d.id);
    expect(ids).toContain("architecture-architecture");
    expect(ids).toContain("architecture-0006-client-only-architecture");
  });

  it("never assigns a status to narrative docs", () => {
    expect(narrative.every((d) => d.status === undefined)).toBe(true);
  });
});
