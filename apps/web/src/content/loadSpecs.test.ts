import { describe, expect, it } from "vitest";

import { documentationEntries } from "./index.js";

describe("loadSpecs (via documentationEntries)", () => {
  const specs = documentationEntries.filter((e) => e.category === "spec");

  it("finds every spec folder under the sibling specs repo", () => {
    expect(specs.length).toBeGreaterThanOrEqual(10);
    const ids = specs.map((s) => s.id);
    expect(ids).toContain("001-competency-model");
    expect(ids).toContain("005-daily-practice");
  });

  it("contains at least one shipped and at least one planned spec", () => {
    const statuses = specs.map((s) => s.status);
    expect(statuses).toContain("shipped");
    expect(statuses).toContain("planned");
  });

  it("extracts a real title, not a raw id, for a known spec", () => {
    const daily = specs.find((s) => s.id === "005-daily-practice");
    expect(daily?.title).toBe("Feature Specification: Daily Practice");
  });
});
